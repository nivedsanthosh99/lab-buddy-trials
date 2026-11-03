import pytest

from apps.history.models import Event


def test_events_cannot_be_changed_or_deleted(lab, owner):
    event = Event.objects.filter(lab=lab).first()
    event.summary = "Rewritten"
    with pytest.raises(PermissionError):
        event.save()
    with pytest.raises(PermissionError):
        event.delete()
    with pytest.raises(PermissionError):
        Event.objects.filter(lab=lab).update(summary="Rewritten")
    with pytest.raises(PermissionError):
        Event.objects.filter(lab=lab).delete()
