"""Reads an uploaded CSV or Excel file into a header row and data rows.

Limits keep a huge or malicious file from using up memory. ``defusedxml``
is installed, so openpyxl parses Excel's XML safely.
"""

import csv
import io

from openpyxl import load_workbook

from apps.core.errors import LabBuddyError

MAXIMUM_FILE_BYTES = 5 * 1024 * 1024
MAXIMUM_ROWS = 5000
MAXIMUM_COLUMNS = 60
MAXIMUM_CELL_LENGTH = 2000


def read_spreadsheet(uploaded_file):
    if uploaded_file.size > MAXIMUM_FILE_BYTES:
        raise LabBuddyError(
            "That file is bigger than 5 MB. Split it into smaller files.", code="file_too_big"
        )

    file_name = uploaded_file.name.lower()
    file_bytes = uploaded_file.read()
    if file_name.endswith(".xlsx"):
        all_rows = read_excel_rows(file_bytes)
    elif file_name.endswith((".csv", ".tsv", ".txt")):
        all_rows = read_csv_rows(file_bytes)
    else:
        raise LabBuddyError("Upload a .csv or .xlsx file.", code="unsupported_file")

    all_rows = [row for row in all_rows if any(cell.strip() for cell in row)]
    if len(all_rows) < 2:
        raise LabBuddyError("The file needs a header row and at least one row of data.", code="file_empty")
    if len(all_rows) - 1 > MAXIMUM_ROWS:
        raise LabBuddyError(f"Import at most {MAXIMUM_ROWS} rows at a time.", code="too_many_rows")

    headers = [header.strip() or f"Column {position + 1}" for position, header in enumerate(all_rows[0])]
    data_rows = [pad_row(row, len(headers)) for row in all_rows[1:]]
    return headers, data_rows


def read_csv_rows(file_bytes):
    try:
        text = file_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = file_bytes.decode("latin-1")
    try:
        dialect = csv.Sniffer().sniff(text[:5000], delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel
    return [clean_row(row) for row in csv.reader(io.StringIO(text), dialect)]


def read_excel_rows(file_bytes):
    try:
        workbook = load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True)
    except Exception as error:
        raise LabBuddyError("That Excel file couldn't be opened.", code="unreadable_file") from error
    first_sheet = workbook.worksheets[0]
    rows = []
    for row_values in first_sheet.iter_rows(values_only=True, max_col=MAXIMUM_COLUMNS):
        rows.append(clean_row(row_values))
        if len(rows) > MAXIMUM_ROWS + 1:
            break
    workbook.close()
    return rows


def clean_row(row_values):
    cells = []
    for value in list(row_values)[:MAXIMUM_COLUMNS]:
        if value is None:
            cells.append("")
        elif hasattr(value, "isoformat"):
            cells.append(value.isoformat()[:10])
        else:
            cells.append(str(value).strip()[:MAXIMUM_CELL_LENGTH])
    return cells


def pad_row(row, length):
    return (row + [""] * length)[:length]
