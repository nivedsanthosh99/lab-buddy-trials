"""What the demo lab contains. Plain lists, so it's easy to change."""

LAB_NAME = "LabFetch Demo Lab"

# The people. Only the admin can sign in; the others make history and ownership look real.
COLLEAGUES = [
    {"display_name": "Rae Researcher", "email": "rae@demo.labfetch", "role": "researcher"},
    {"display_name": "Tom Technician", "email": "tom@demo.labfetch", "role": "technician"},
    {"display_name": "Tia Trainee", "email": "tia@demo.labfetch", "role": "trainee"},
]

PLASMIDS = [
    ("pUC19", "Ampicillin", "lacZα"),
    ("pET28a-GFP", "Kanamycin", "EGFP"),
    ("pLKO.1-shGAPDH", "Ampicillin", "shGAPDH"),
    ("pcDNA3.1-mCherry", "Ampicillin", "mCherry"),
    ("pMD2.G", "Ampicillin", "VSV-G"),
    ("psPAX2", "Ampicillin", "Gag-Pol"),
    ("pX330", "Ampicillin", "SpCas9"),
    ("pGEX-6P-1", "Ampicillin", "GST"),
    ("pLenti-GFP-P3", "Ampicillin", "EGFP"),
    ("pET21b-His-TEV", "Ampicillin", "His-TEV"),
    ("pAAV-CAG-tdTomato", "Ampicillin", "tdTomato"),
    ("pCMV-VSV-G", "Ampicillin", "VSV-G"),
]

GLYCEROL_STOCKS = [
    "E. coli DH5α",
    "E. coli BL21(DE3)",
    "E. coli Stbl3",
    "E. coli TOP10",
    "DH5α + pUC19",
    "BL21 + pET28a-GFP",
    "Stbl3 + pLKO.1",
    "TOP10 + pGEX-6P-1",
]

# (name, host, target, dilution, lot, days until expiry)
ANTIBODIES = [
    ("Anti-GAPDH", "Mouse", "GAPDH", "1:5000", "88412", 400),
    ("Anti-β-actin", "Rabbit", "β-actin", "1:2000", "77103", 20),
    ("Anti-GFP", "Chicken", "GFP", "1:1000", "64220", -10),
    ("Anti-mouse HRP", "Goat", "Mouse IgG", "1:10000", "51990", 200),
    ("Anti-rabbit Alexa 488", "Donkey", "Rabbit IgG", "1:500", "39001", 45),
    ("Anti-Ki-67", "Rabbit", "Ki-67", "1:200", "22874", 300),
]

CELL_LINES = [("HEK293T", 5, 4), ("HeLa", 12, 3), ("A549", 8, 2), ("NIH/3T3", 15, 2)]

# (name, sequence)
PRIMERS = [
    ("GAPDH fwd", "GAAGGTGAAGGTCGGAGTC"),
    ("GAPDH rev", "GAAGATGGTGATGGGATTTC"),
    ("M13 fwd", "GTAAAACGACGGCCAGT"),
    ("M13 rev", "CAGGAAACAGCTATGAC"),
    ("T7 promoter", "TAATACGACTCACTATAGGG"),
    ("CMV fwd", "CGCAAATGGGCGGTAGGCGTG"),
]

# (name, quantity, unit, low-stock level, CAS number, hazard)
CHEMICALS = [
    ("Tris base", "500", "g", "100", "77-86-1", ""),
    ("Sodium chloride", "1000", "g", "200", "7647-14-5", ""),
    ("Ampicillin sodium salt", "5", "g", "10", "69-52-3", "Sensitiser"),
    ("Agarose", "250", "g", "50", "9012-36-6", ""),
    ("Kanamycin sulfate", "25", "g", "5", "25389-94-0", ""),
    ("SDS", "80", "g", "100", "151-21-3", "Flammable, irritant"),
    ("DMSO", "450", "mL", "100", "67-68-5", ""),
    ("Ethidium bromide", "8", "mL", "5", "1239-45-8", "Toxic"),
]

# (name, quantity, unit, low-stock level)
CONSUMABLES = [
    ("Cryovials 2 mL", "120", "pcs", "200"),
    ("Pipette tips 200 µL", "960", "pcs", "480"),
    ("Petri dishes 90 mm", "40", "pcs", "50"),
    ("Nitrile gloves M", "3", "boxes", "2"),
]

# Barcodes scanned at the freezer that nobody has described yet.
PENDING_SCANS = ["FX0042871", "FX0042872", "LOT-55120-B"]
