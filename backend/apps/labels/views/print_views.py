from django.http import HttpResponse
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.views import APIView

from apps.access.policies import (
    get_visible_storage_node,
    require_permission_anywhere,
    visible_items,
    visible_storage_nodes,
)
from apps.history.recording import record_event
from apps.items.models import Item
from apps.labels.pdf.label_content import item_label, storage_label
from apps.labels.pdf.render import render_labels_pdf
from apps.labels.qr_links import qr_link
from apps.labels.queue import queued_records
from apps.labels.serializers import MAXIMUM_LABELS_PER_PRINT, PrintRequestSerializer
from apps.labels.views.template_views import templates_in_lab


class PrintLabelsView(APIView):
    """Returns a PDF of labels for chosen items, a whole box, or storage locations."""

    def post(self, request):
        require_permission_anywhere(request, "labels.print")
        form = PrintRequestSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        submitted = form.validated_data
        template = get_object_or_404(templates_in_lab(request), pk=submitted["template"])

        if submitted["from_queue"]:
            chosen_items, label_contents = self.queue_labels(request)
        else:
            chosen_items = self.chosen_items(request, submitted)
            label_contents = [item_label(item, qr_link(request, item.short_id)) for item in chosen_items]
            label_contents += self.storage_labels(request, submitted)
        label_contents = [content for content in label_contents for _ in range(submitted["copies"])]
        if not label_contents:
            raise ValidationError("Choose at least one item or box to print.")
        if len(label_contents) > MAXIMUM_LABELS_PER_PRINT:
            raise ValidationError(f"Print at most {MAXIMUM_LABELS_PER_PRINT} labels at once.")

        pdf_bytes = render_labels_pdf(template, label_contents, skip_first=submitted["skip_first"])
        # Which template version printed which items, so a label can be traced later.
        for item in chosen_items:
            record_event(
                lab=request.user.lab,
                actor=request.user,
                kind="item.label_printed",
                item=item,
                summary=f"Label printed · {template.name}",
                details={
                    "template_id": template.pk,
                    "template_version": template.version,
                    "copies": submitted["copies"],
                },
            )
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = 'inline; filename="labels.pdf"'
        return response

    def queue_labels(self, request):
        """The queue in the order things were added: items and locations mixed."""
        items, contents = [], []
        for _, item, node in queued_records(request):
            if item:
                items.append(item)
                contents.append(item_label(item, qr_link(request, item.short_id)))
            else:
                contents.append(storage_label(node, qr_link(request, node.short_id)))
        return items, contents

    def chosen_items(self, request, submitted):
        items = visible_items(request).select_related("owner", "item_type", "lot", "storage_node")
        if submitted.get("whole_box"):
            box = get_visible_storage_node(request, submitted["whole_box"])
            return list(
                items.filter(storage_node=box, status__in=Item.STATUSES_IN_STORAGE).order_by(
                    "slot_row", "slot_column"
                )
            )
        if submitted.get("item_ids"):
            items_by_id = {item.pk: item for item in items.filter(pk__in=submitted["item_ids"])}
            # Keep the order the person chose; quietly skip IDs they can't see.
            return [items_by_id[item_id] for item_id in submitted["item_ids"] if item_id in items_by_id]
        return []

    def storage_labels(self, request, submitted):
        if not submitted.get("storage_node_ids"):
            return []
        nodes_by_id = {
            node.pk: node
            for node in visible_storage_nodes(request)
            .filter(pk__in=submitted["storage_node_ids"])
            .select_related("parent", "owner_group")
        }
        return [
            storage_label(nodes_by_id[node_id], qr_link(request, nodes_by_id[node_id].short_id))
            for node_id in submitted["storage_node_ids"]
            if node_id in nodes_by_id
        ]
