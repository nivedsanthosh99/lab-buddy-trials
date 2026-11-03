"""Fills an empty install with a small, realistic lab so people can try it in a minute.

    python manage.py load_demo_data

Creates a lab owner (demo@example.org) whose password is printed once.
"""

import secrets

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.core.lab_setup import create_lab_with_owner
from apps.core.models import Lab
from apps.items.models import ItemType
from apps.items.services.creation import create_item, split_into_aliquots
from apps.storage.models import StorageNode
from apps.storage.starter_templates import create_boxes, create_from_starter_template

DEMO_PLASMIDS = [
    "pUC19",
    "pET28a-GFP",
    "pLKO.1-shGAPDH",
    "pcDNA3.1-mCherry",
    "pMD2.G",
    "psPAX2",
    "pX330",
    "pGEX-6P-1",
]
DEMO_CHEMICALS = [
    ("Tris base", "500", "g", "100"),
    ("Sodium chloride", "1000", "g", "200"),
    ("Ampicillin", "5", "g", "10"),
    ("Agarose", "250", "g", "50"),
]


class Command(BaseCommand):
    help = "Creates a demo lab with freezers, boxes and items."

    @transaction.atomic
    def handle(self, *args, **options):
        if Lab.objects.exists():
            raise CommandError("Lab Buddy is already set up; demo data is only for a fresh install.")

        demo_password = secrets.token_urlsafe(12)
        lab, owner = create_lab_with_owner(
            lab_name="Demo Lab",
            owner_email="demo@example.org",
            owner_display_name="Demo Owner",
            owner_password=demo_password,
        )
        freezer = create_from_starter_template(
            lab=lab, actor=owner, template_key="upright_minus_80", unit_name="Freezer 1 (−80 °C)"
        )
        first_rack = (
            StorageNode.objects.filter(path__startswith=freezer.path, kind="rack").order_by("id").first()
        )
        plasmid_box, cell_box = create_boxes(
            lab=lab, actor=owner, parent=first_rack, count=2, name_pattern="Box {number}", rows=9, columns=9
        )

        plasmid_type = ItemType.objects.get(lab=lab, preset_key="plasmid")
        for position, plasmid_name in enumerate(DEMO_PLASMIDS):
            create_item(
                lab=lab,
                actor=owner,
                name=plasmid_name,
                item_type=plasmid_type,
                storage_node=plasmid_box,
                slot_row=1 + position // 9,
                slot_column=1 + position % 9,
                concentration="100 ng/µL",
                field_values={"resistance": "Ampicillin" if position % 2 == 0 else "Kanamycin"},
            )

        cell_type = ItemType.objects.get(lab=lab, preset_key="cell_line")
        hek_stock = create_item(
            lab=lab,
            actor=owner,
            name="HEK293T P5",
            item_type=cell_type,
            storage_node=cell_box,
            slot_row=1,
            slot_column=1,
            field_values={"passage": "5"},
        )
        split_into_aliquots(
            source_item=hek_stock, actor=owner, how_many=4, storage_node=cell_box, starting_slot=(2, 1)
        )

        shelf = create_from_starter_template(
            lab=lab, actor=owner, template_key="chemical_cabinet", unit_name="Chemical cabinet"
        )
        top_shelf = StorageNode.objects.filter(parent=shelf).order_by("sort_order").first()
        chemical_type = ItemType.objects.get(lab=lab, preset_key="chemical")
        for name, quantity, unit, low_stock_at in DEMO_CHEMICALS:
            create_item(
                lab=lab,
                actor=owner,
                name=name,
                item_type=chemical_type,
                storage_node=top_shelf,
                quantity=quantity,
                quantity_unit=unit,
                low_stock_threshold=low_stock_at,
            )

        # Demo installs skip the authenticator-app requirement so people can look around quickly.
        lab.require_two_factor = False
        lab.save(update_fields=["require_two_factor"])

        self.stdout.write(self.style.SUCCESS("Demo lab created."))
        self.stdout.write(f"Sign in as demo@example.org with password: {demo_password}")
        self.stdout.write("Turn on “Everyone must use an authenticator app” in Lab settings before real use.")
