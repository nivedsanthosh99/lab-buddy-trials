from django.http import HttpResponse
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import (
    get_visible_storage_node,
    require_lab_permission,
    require_permission_anywhere,
    visible_items,
    visible_storage_nodes,
)
from apps.history.recording import record_event
from apps.items.models import Item
from apps.labels.models import LabelTemplate
from apps.labels.pdf.label_content import item_label, storage_label
from apps.labels.pdf.render import render_labels_pdf
from apps.labels.qr_links import qr_link
from apps.labels.serializers import MAXIMUM_LABELS_PER_PRINT, LabelTemplateSerializer, PrintRequestSerializer


def templates_in_lab(request):
    return LabelTemplate.objects.filter(lab=request.user.lab)


class LabelTemplateListView(APIView):
    def get(self, request):
        return Response(LabelTemplateSerializer(templates_in_lab(request), many=True).data)

    def post(self, request):
        require_lab_permission(request, "labels.edit_templates")
        form = LabelTemplateSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        template = form.save(lab=request.user.lab)
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="labels.template_created",
            summary=f"Created label template “{template.name}”",
        )
        return Response(LabelTemplateSerializer(template).data, status=status.HTTP_201_CREATED)


class LabelTemplateDetailView(APIView):
    def patch(self, request, template_id):
        require_lab_permission(request, "labels.edit_templates")
        form = LabelTemplateSerializer(
            get_object_or_404(templates_in_lab(request), pk=template_id), data=request.data, partial=True
        )
        form.is_valid(raise_exception=True)
        form.save()
        return Response(form.data)

    def delete(self, request, template_id):
        require_lab_permission(request, "labels.edit_templates")
        get_object_or_404(templates_in_lab(request), pk=template_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PrintLabelsView(APIView):
    """Returns a PDF of labels for chosen items, a whole box, or storage locations."""

    def post(self, request):
        require_permission_anywhere(request, "labels.print")
        form = PrintRequestSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data
        template = get_object_or_404(templates_in_lab(request), pk=submitted["template"])

        label_contents = self.item_labels(request, submitted, template) + self.storage_labels(
            request, submitted, template
        )
        label_contents = [content for content in label_contents for _ in range(submitted["copies"])]
        if not label_contents:
            raise ValidationError("Choose at least one item or box to print.")
        if len(label_contents) > MAXIMUM_LABELS_PER_PRINT:
            raise ValidationError(f"Print at most {MAXIMUM_LABELS_PER_PRINT} labels at once.")

        pdf_bytes = render_labels_pdf(template, label_contents, skip_first=submitted["skip_first"])
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = 'inline; filename="labels.pdf"'
        return response

    def item_labels(self, request, submitted, template):
        items = visible_items(request).select_related("owner", "item_type", "lot", "storage_node")
        if submitted.get("whole_box"):
            box = get_visible_storage_node(request, submitted["whole_box"])
            chosen_items = items.filter(storage_node=box, status__in=Item.STATUSES_IN_STORAGE).order_by(
                "slot_row", "slot_column"
            )
        elif submitted.get("item_ids"):
            items_by_id = {item.pk: item for item in items.filter(pk__in=submitted["item_ids"])}
            # Keep the order the person chose; silently skip IDs they can't see.
            chosen_items = [
                items_by_id[item_id] for item_id in submitted["item_ids"] if item_id in items_by_id
            ]
        else:
            return []
        return [item_label(item, template.fields, qr_link(request, item.short_id)) for item in chosen_items]

    def storage_labels(self, request, submitted, template):
        if not submitted.get("storage_node_ids"):
            return []
        nodes_by_id = {
            node.pk: node
            for node in visible_storage_nodes(request)
            .filter(pk__in=submitted["storage_node_ids"])
            .select_related("parent", "owner_group")
        }
        return [
            storage_label(
                nodes_by_id[node_id], template.fields, qr_link(request, nodes_by_id[node_id].short_id)
            )
            for node_id in submitted["storage_node_ids"]
            if node_id in nodes_by_id
        ]
