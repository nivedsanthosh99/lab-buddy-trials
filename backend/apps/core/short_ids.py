"""Short, random IDs printed on labels and encoded in QR codes.

They use letters and digits that are hard to confuse on a frosty tube
(no 0/O, 1/I/L). Eight characters give about a trillion combinations, so
IDs can't be guessed; access is still checked whenever one is opened.
"""

import secrets

SHORT_ID_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
SHORT_ID_LENGTH = 8


def new_short_id():
    return "".join(secrets.choice(SHORT_ID_ALPHABET) for _ in range(SHORT_ID_LENGTH))


def new_unique_short_id(model_class):
    while True:
        candidate = new_short_id()
        if not model_class.objects.filter(short_id=candidate).exists():
            return candidate
