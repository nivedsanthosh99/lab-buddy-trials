"""Turning (row, column) into names like "A1" and back.

Rows and columns count from 1. Row 1 is the top row of the box.
"""

import re
import string

from apps.storage.models import SlotNaming

ROW_LETTERS = string.ascii_uppercase


def slot_name(node, row, column):
    if row is None or column is None:
        return ""
    if node.slot_naming == SlotNaming.NUMBERS:
        return str((row - 1) * node.columns + column)
    return f"{row_letters(row)}{column}"


def row_letters(row):
    """1 → A, 26 → Z, 27 → AA (for very tall grids)."""
    letters = ""
    while row > 0:
        row, remainder = divmod(row - 1, 26)
        letters = ROW_LETTERS[remainder] + letters
    return letters


def parse_slot_name(node, text):
    """ "B3" → (2, 3). Returns None if the text isn't a slot in this box."""
    cleaned_text = (text or "").strip().upper()
    if not node.has_slots or not cleaned_text:
        return None

    if cleaned_text.isdigit():
        position = int(cleaned_text)
        if not 1 <= position <= node.capacity:
            return None
        row, column_index = divmod(position - 1, node.columns)
        return row + 1, column_index + 1

    letter_and_number = re.fullmatch(r"([A-Z]{1,2})\s*-?\s*(\d{1,3})", cleaned_text)
    if not letter_and_number:
        return None
    letters, column_text = letter_and_number.groups()
    row = 0
    for letter in letters:
        row = row * 26 + ROW_LETTERS.index(letter) + 1
    column = int(column_text)
    if 1 <= row <= node.rows and 1 <= column <= node.columns:
        return row, column
    return None


def all_slots_in_order(node, starting_at=(1, 1)):
    """Every (row, column) reading across each row, from a starting slot."""
    if not node.has_slots:
        return []
    every_slot = [(row, column) for row in range(1, node.rows + 1) for column in range(1, node.columns + 1)]
    return (
        every_slot[every_slot.index(tuple(starting_at)) :] if tuple(starting_at) in every_slot else every_slot
    )
