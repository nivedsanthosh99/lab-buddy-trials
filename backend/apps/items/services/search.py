"""Search that forgives case, spaces and hyphens, and suggests close names.

It runs on plain database queries, so it works the same on SQLite and
Postgres without a search server.
"""

import difflib

from apps.items.services.normalising import normalise_text

MAXIMUM_SUGGESTIONS = 3


def filter_by_search_words(items, query_text):
    """Every word of the search must appear somewhere in the item."""
    for word in normalise_text(query_text).split():
        items = items.filter(search_text__contains=word)
    return items


def suggest_similar_names(items, query_text):
    """ "Did you mean…?" for when nothing matched, e.g. a typo like "pUC91"."""
    normalised_query = normalise_text(query_text)
    if not normalised_query:
        return []
    known_names = list(items.values_list("name", flat=True).distinct()[:5000])
    names_by_normalised_form = {normalise_text(name): name for name in known_names}
    close_matches = difflib.get_close_matches(
        normalised_query, names_by_normalised_form.keys(), n=MAXIMUM_SUGGESTIONS, cutoff=0.6
    )
    return [names_by_normalised_form[match] for match in close_matches]
