from django.http import FileResponse, StreamingHttpResponse
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.access.policies import require_lab_permission, visible_items
from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.items.services.filtering import filter_items
from apps.items.views.references import ancestor_names_for, find_storage_node
from apps.transfer.backups import create_backup_file
from apps.transfer.exporting import stream_items_as_csv
from apps.transfer.importing.column_matching import IMPORT_TARGETS, suggest_column_mapping
from apps.transfer.importing.reading_files import read_spreadsheet
from apps.transfer.importing.saving_rows import ImportRun, describe_results
from apps.transfer.importing.undoing import undo_import
from apps.transfer.models import ImportJob
from apps.transfer.serializers import ImportJobSerializer, ImportMappingSerializer, ImportUploadSerializer

SAMPLE_ROW_COUNT = 5


def import_jobs_for(request):
    return ImportJob.objects.filter(lab=request.user.lab, created_by=request.user)


class ImportListView(APIView):
    def get(self, request):
        require_lab_permission(request, "data.import")
        return Response(ImportJobSerializer(import_jobs_for(request)[:20], many=True).data)

    def post(self, request):
        """Step 1: upload the file. Returns its columns and a suggested matching."""
        require_lab_permission(request, "data.import")
        form = ImportUploadSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        headers, rows = read_spreadsheet(form.validated_data["file"])
        job = ImportJob.objects.create(
            lab=request.user.lab,
            created_by=request.user,
            file_name=form.validated_data["file"].name[:255],
            headers=headers,
            rows=rows,
            column_mapping=suggest_column_mapping(headers),
            target_storage_node=find_storage_node(request, form.validated_data.get("target_storage_node")),
        )
        return Response(
            {
                "job": ImportJobSerializer(job).data,
                "sample_rows": rows[:SAMPLE_ROW_COUNT],
                "row_count": len(rows),
                "targets": IMPORT_TARGETS,
            },
            status=status.HTTP_201_CREATED,
        )


class ImportStepView(APIView):
    """Step 2: preview with a column matching. Step 3: save. Later: undo."""

    def post(self, request, job_id, step):
        require_lab_permission(request, "data.import")
        if step not in {"preview", "save", "undo"}:
            raise NotFound()
        job = get_object_or_404(import_jobs_for(request), pk=job_id)

        if step == "undo":
            undo_import(job, request.user)
            return Response(ImportJobSerializer(job).data)

        if job.status != ImportJob.STATUS_PREVIEWING:
            raise LabFetchError("This import was already saved.", code="already_saved")

        form = ImportMappingSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        job.column_mapping = form.validated_data["column_mapping"]
        if "target_storage_node" in form.validated_data:
            job.target_storage_node = find_storage_node(request, form.validated_data["target_storage_node"])
        job.save(update_fields=["column_mapping", "target_storage_node"])

        keep_changes = step == "save"
        results = ImportRun(request, job).run(keep_changes=keep_changes)
        if keep_changes:
            record_event(
                lab=job.lab,
                actor=request.user,
                kind="data.imported",
                summary=f"Imported {len(job.created_item_ids)} items from {job.file_name}",
                details={"import_job_id": job.pk},
            )
        return Response({"job": ImportJobSerializer(job).data, "results": describe_results(results)})


class ExportItemsView(APIView):
    """CSV of every item the user can see, with the same filters as search."""

    def get(self, request):
        require_lab_permission(request, "data.export")
        items = filter_items(
            visible_items(request).select_related("storage_node", "item_type", "owner", "lot", "made_from"),
            request.query_params,
            request.user,
        ).order_by("name", "id")
        ancestor_names = ancestor_names_for(items)
        record_event(
            lab=request.user.lab, actor=request.user, kind="data.exported", summary="Exported items to CSV"
        )
        response = StreamingHttpResponse(
            stream_items_as_csv(items.iterator(), ancestor_names), content_type="text/csv; charset=utf-8"
        )
        response["Content-Disposition"] = 'attachment; filename="labfetch-items.csv"'
        return response


class BackupView(APIView):
    def post(self, request):
        require_lab_permission(request, "admin.backups")
        backup_path, download_name = create_backup_file()
        record_event(
            lab=request.user.lab,
            actor=request.user,
            kind="admin.backup_downloaded",
            summary="Downloaded a full backup",
        )
        backup_file = backup_path.open("rb")
        backup_path.unlink()  # The open file stays readable until the download ends.
        backup_path.parent.rmdir()
        return FileResponse(backup_file, as_attachment=True, filename=download_name)
