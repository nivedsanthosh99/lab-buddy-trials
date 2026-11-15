"""Matches location text from a spreadsheet, like "Freezer 2 > Rack B > Box 7",
to a storage location the importing person can use."""

import re

from apps.items.services.normalising import normalise_text

PATH_SEPARATORS = re.compile(r"\s*(?:>|›|/|\\|\|)\s*")


class LocationFinder:
    def __init__(self, visible_nodes):
        names_by_id = {node.pk: node.name for node in visible_nodes}
        self.nodes_by_full_path = {}
        self.nodes_by_last_name = {}
        for node in visible_nodes:
            path_names = [names_by_id.get(ancestor_id, "") for ancestor_id in node.ancestor_ids] + [node.name]
            self.nodes_by_full_path[self.normalise_path(path_names)] = node
            self.nodes_by_last_name.setdefault(normalise_text(node.name), []).append(node)

    @staticmethod
    def normalise_path(names):
        return " > ".join(normalise_text(name) for name in names if name)

    def find(self, location_text):
        """Returns (node, problem). Exactly one of them is None."""
        parts = [part for part in PATH_SEPARATORS.split(location_text.strip()) if part]
        if not parts:
            return None, None

        exact_match = self.nodes_by_full_path.get(self.normalise_path(parts))
        if exact_match is not None:
            return exact_match, None

        matches_by_last_name = self.nodes_by_last_name.get(normalise_text(parts[-1]), [])
        if len(matches_by_last_name) == 1:
            return matches_by_last_name[0], None
        if len(matches_by_last_name) > 1:
            return (
                None,
                f"“{parts[-1]}” matches more than one place. Write the full path, e.g. Freezer › Rack › Box.",
            )
        return None, f"No storage called “{location_text}”."
