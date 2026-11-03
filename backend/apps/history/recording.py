from apps.history.models import Event


def record_event(*, lab, actor, kind, summary, item=None, storage_node=None, reason="", details=None):
    return Event.objects.create(
        lab=lab,
        actor=actor,
        kind=kind,
        summary=summary[:300],
        item=item,
        storage_node=storage_node,
        reason=(reason or "")[:500],
        details=details or {},
    )
