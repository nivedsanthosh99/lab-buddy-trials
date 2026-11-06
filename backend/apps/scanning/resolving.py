"""What a scanned code points to.

A code can be one of our short IDs (from a LabFetch label or box lid),
a full LabFetch QR link, or a barcode already printed on a tube.
"""

import re
from dataclasses import dataclass

from apps.access.policies import can_open_storage_node, get_access_profile
from apps.items.models import Item
from apps.storage.models import StorageNode

# Labels write the link in capitals (/Q/…), so both cases are accepted.
QR_LINK_PATTERN = re.compile(r"/q/([A-Za-z0-9]{4,12})/?$", re.IGNORECASE)


@dataclass
class ScanResult:
    kind: str  # "item", "storage_node", "no_access", or "unknown"
    record_id: int | None = None
    owning_group_name: str | None = None


def extract_code(scanned_text):
    scanned_text = (scanned_text or "").strip()
    qr_link_match = QR_LINK_PATTERN.search(scanned_text)
    return qr_link_match.group(1) if qr_link_match else scanned_text


def resolve_scan(request, scanned_text):
    code = extract_code(scanned_text)
    if not code:
        return ScanResult("unknown")
    lab = request.user.lab

    item = (
        Item.objects.filter(lab=lab, deleted_at__isnull=True, short_id=code.upper())
        .select_related("storage_node")
        .first()
        or Item.objects.filter(lab=lab, deleted_at__isnull=True, external_barcode=code)
        .select_related("storage_node")
        .first()
    )
    if item is not None:
        profile = get_access_profile(request)
        can_see = (
            profile.can_on_item("items.view", item) or item.owner_id == request.user.pk
        ) and profile.visibility_allows(item)
        if can_see:
            return ScanResult("item", item.pk)
        return no_access_result(item.storage_node)

    node = StorageNode.objects.filter(lab=lab, short_id=code.upper(), archived_at__isnull=True).first()
    if node is not None:
        if can_open_storage_node(request, node):
            return ScanResult("storage_node", node.pk)
        return no_access_result(node)

    return ScanResult("unknown")


def no_access_result(node):
    """ "Ask Organoid team for access", without showing anything else."""
    owning_group = node.owner_group if node is not None else None
    return ScanResult("no_access", owning_group_name=owning_group.name if owning_group else None)
