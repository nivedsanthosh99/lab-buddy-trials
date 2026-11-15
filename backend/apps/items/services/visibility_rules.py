"""What happens to an item's visibility when it moves into a container.

Rule: moving never makes an item *easier* to see. If the new container is
stricter (for example a private box), the item becomes that strict too.
"""

from apps.core.visibility import Visibility

STRICTNESS = {Visibility.ORGANIZATION: 0, Visibility.GROUPS: 1, Visibility.PRIVATE: 2}


def tighten_to_container(item, storage_node):
    if storage_node is None:
        return
    if STRICTNESS[storage_node.visibility] <= STRICTNESS[item.visibility]:
        return
    item.visibility = storage_node.visibility
    item.save(update_fields=["visibility"])
    if storage_node.visibility == Visibility.GROUPS:
        item.visible_groups.set(storage_node.visible_groups.all())
