from django.db import transaction
from django.db.models import F
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import require_lab_permission
from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.labels.models import LabelTemplate
from apps.labels.serializers import LabelTemplateSerializer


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
        template = get_object_or_404(templates_in_lab(request), pk=template_id)
        form = LabelTemplateSerializer(template, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        with transaction.atomic():
            # Every save is a new version; prints record which version they used.
            form.save(version=F("version") + 1)
            template.refresh_from_db()
            record_event(
                lab=request.user.lab,
                actor=request.user,
                kind="labels.template_changed",
                summary=f"Saved label template “{template.name}” (version {template.version})",
            )
        return Response(LabelTemplateSerializer(template).data)

    def delete(self, request, template_id):
        require_lab_permission(request, "labels.edit_templates")
        template = get_object_or_404(templates_in_lab(request), pk=template_id)
        if templates_in_lab(request).count() <= 1:
            raise LabFetchError("At least one template is required.", code="last_template")
        if template.built_in_key:
            raise PermissionDenied("Built-in templates can't be deleted. Duplicate one to make your own.")
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="labels.template_deleted",
            summary=f"Deleted label template “{template.name}”",
        )
        template.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LabelTemplateDuplicateView(APIView):
    def post(self, request, template_id):
        require_lab_permission(request, "labels.edit_templates")
        original = get_object_or_404(templates_in_lab(request), pk=template_id)
        copy = LabelTemplate.objects.get(pk=original.pk)
        copy.pk = None
        copy.built_in_key = ""
        copy.version = 1
        copy.name = f"{original.name} (copy)"[:100]
        copy.save()
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="labels.template_created",
            summary=f"Duplicated label template “{original.name}”",
        )
        return Response(LabelTemplateSerializer(copy).data, status=status.HTTP_201_CREATED)
