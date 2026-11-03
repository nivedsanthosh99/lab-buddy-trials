from rest_framework.generics import ListAPIView

from apps.access.policies import require_lab_permission
from apps.history.models import Event
from apps.history.serializers import EventSerializer


class AuditLogView(ListAPIView):
    """Everything that happened in the lab, newest first. Admins only."""

    serializer_class = EventSerializer

    def get_queryset(self):
        require_lab_permission(self.request, "admin.view_audit_log")
        events = Event.objects.filter(lab=self.request.user.lab).select_related("actor")
        kind_prefix = self.request.query_params.get("kind")
        if kind_prefix:
            events = events.filter(kind__startswith=kind_prefix)
        return events
