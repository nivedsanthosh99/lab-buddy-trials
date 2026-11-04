"""Where locations sit inside their parent, for the visual layout builder.

Each location inside a parent has a cell (grid_row, grid_column), counted
from 1. A parent's child_layout says which way new locations line up:
shelves in a freezer stack top to bottom, racks on a shelf stand side by
side. Locations without a saved cell are placed after the others in that
direction, so older data still draws sensibly.
"""

from collections import defaultdict

from django.db import transaction

from apps.core.errors import LabFetchError
from apps.history.recording import record_event
from apps.storage.models import ChildLayout, StorageKind, StorageNode

MAXIMUM_LAYOUT_SIZE = 30

# What most labs have: shelves stack in a freezer, racks stand side by side on a shelf.
SIDE_BY_SIDE_KINDS = {StorageKind.SHELF, StorageKind.DRAWER, StorageKind.ROOM}

SIDES = ("above", "below", "left", "right")


def direction_of(parent):
    """The parent's chosen direction, or the usual one for its kind."""
    if parent is None:
        return ChildLayout.VERTICAL
    if parent.child_layout:
        return parent.child_layout
    return ChildLayout.HORIZONTAL if parent.kind in SIDE_BY_SIDE_KINDS else ChildLayout.VERTICAL


def lay_out_children(parent, children):
    """{child id: (row, column)}. Saved cells are kept; the rest follow in the parent's direction."""
    positions = {}
    taken = set()
    for child in children:
        cell = (child.grid_row, child.grid_column)
        if child.grid_row and child.grid_column and cell not in taken:
            positions[child.pk] = cell
            taken.add(cell)

    goes_down = direction_of(parent) == ChildLayout.VERTICAL
    last_row = max((row for row, _ in taken), default=0)
    last_column = max((column for _, column in taken), default=0)
    for child in sorted(children, key=lambda node: (node.sort_order, node.name, node.pk)):
        if child.pk in positions:
            continue
        if goes_down:
            last_row += 1
            positions[child.pk] = (last_row, 1)
        else:
            last_column += 1
            positions[child.pk] = (1, last_column)
    return positions


def layout_for_lab(lab):
    """Cells for every location in the lab, worked out once for the whole tree."""
    nodes = list(StorageNode.objects.filter(lab=lab, archived_at__isnull=True))
    nodes_by_id = {node.pk: node for node in nodes}
    children_by_parent = defaultdict(list)
    for node in nodes:
        children_by_parent[node.parent_id].append(node)

    positions = {}
    for parent_id, children in children_by_parent.items():
        positions.update(lay_out_children(nodes_by_id.get(parent_id), children))
    directions = {node.pk: direction_of(node) for node in nodes}
    return positions, directions


def siblings_of(parent, lab):
    return list(StorageNode.objects.filter(lab=lab, parent=parent, archived_at__isnull=True))


def save_cells(children, positions):
    for child in children:
        child.grid_row, child.grid_column = positions[child.pk]
    StorageNode.objects.bulk_update(children, ["grid_row", "grid_column"])


@transaction.atomic
def arrange_in_a_line(*, parent, direction, actor):
    """Puts every location inside `parent` in one column (top to bottom) or one row (side by side)."""
    children = siblings_of(parent, parent.lab)
    current = lay_out_children(parent, children)
    in_reading_order = sorted(children, key=lambda child: current[child.pk])
    for index, child in enumerate(in_reading_order, start=1):
        current[child.pk] = (index, 1) if direction == ChildLayout.VERTICAL else (1, index)
    save_cells(children, current)
    parent.child_layout = direction
    parent.save(update_fields=["child_layout"])
    record_event(
        lab=parent.lab,
        actor=actor,
        kind="storage.layout_changed",
        storage_node=parent,
        summary=f"Arranged “{parent.name}” {ChildLayout(direction).label.lower()}",
    )


@transaction.atomic
def move_to_cells(*, parent, new_cells, actor):
    """Saves cells chosen in the builder: {child id: (row, column)}. Cells must not overlap."""
    children = siblings_of(parent, parent.lab)
    children_ids = {child.pk for child in children}
    if not set(new_cells) <= children_ids:
        raise LabFetchError("Only locations inside this one can be arranged here.", code="not_a_child")
    for row, column in new_cells.values():
        if not (1 <= row <= MAXIMUM_LAYOUT_SIZE and 1 <= column <= MAXIMUM_LAYOUT_SIZE):
            raise LabFetchError(f"Layouts can be at most {MAXIMUM_LAYOUT_SIZE}×{MAXIMUM_LAYOUT_SIZE}.", code="layout_too_big")

    positions = {**lay_out_children(parent, children), **new_cells}
    if len(set(positions.values())) != len(positions):
        raise LabFetchError("Two locations can't share one place.", code="layout_overlap")
    save_cells(children, positions)
    record_event(
        lab=parent.lab,
        actor=actor,
        kind="storage.layout_changed",
        storage_node=parent,
        summary=f"Rearranged the inside of “{parent.name}”",
    )


def make_room(positions, source_cell, side):
    """Frees the cell next to `source_cell` on `side` and returns it.

    Like "insert cells" in Excel: a copy to the right goes in the next cell and
    pushes the rest of that row along; a copy to the left takes the source's
    cell and pushes the source and the rest of the row along. Above and below
    do the same in the source's column. `positions` is changed in place.
    """
    row, column = source_cell
    if side == "right":
        target = (row, column + 1)
    elif side == "below":
        target = (row + 1, column)
    else:  # left or above: the copy takes the source's place.
        target = (row, column)

    pushes_along_row = side in {"left", "right"}
    for sibling_id, (sibling_row, sibling_column) in positions.items():
        if pushes_along_row and sibling_row == target[0] and sibling_column >= target[1]:
            positions[sibling_id] = (sibling_row, sibling_column + 1)
        elif not pushes_along_row and sibling_column == target[1] and sibling_row >= target[0]:
            positions[sibling_id] = (sibling_row + 1, sibling_column)

    if max(max(cell) for cell in [*positions.values(), target]) > MAXIMUM_LAYOUT_SIZE:
        raise LabFetchError(f"Layouts can be at most {MAXIMUM_LAYOUT_SIZE}×{MAXIMUM_LAYOUT_SIZE}.", code="layout_too_big")
    return target
