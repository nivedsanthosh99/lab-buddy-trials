"""Builds the demo lab: people, freezers, boxes and a few hundred realistic records."""

import secrets
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.access.built_in_roles import BUILT_IN_ROLES
from apps.access.models import Grant, Group, Membership, Role
from apps.accounts.models import User
from apps.core.demo import catalogue
from apps.core.lab_setup import create_lab_with_owner
from apps.items.models import ItemType
from apps.items.services import custody
from apps.items.services.creation import create_item, split_into_aliquots
from apps.scanning.models import PendingScan
from apps.storage.models import StorageNode
from apps.storage.starter_templates import create_from_starter_template
from apps.storage.tree_changes import change_visibility, create_storage_node


@transaction.atomic
def build_demo_lab(*, owner_login, owner_password, owner_name="Lab Admin"):
    """Creates the lab and its owner, then fills it. Returns (lab, owner)."""
    lab, owner = create_lab_with_owner(
        lab_name=catalogue.LAB_NAME,
        owner_email="placeholder@demo.labfetch",
        owner_display_name=owner_name,
        owner_password=secrets.token_urlsafe(24),  # Replaced just below.
    )
    # The demo login may be a plain name like "admin", which isn't an email
    # and wouldn't pass the password rules, so it is set directly here.
    owner.email = owner_login
    owner.set_password(owner_password)
    owner.save(update_fields=["email", "password"])

    # Demo labs don't ask for an authenticator app, so there's nothing to set up.
    lab.require_two_factor = False
    lab.save(update_fields=["require_two_factor"])

    colleagues = add_colleagues(lab)
    item_types = {item_type.preset_key: item_type for item_type in ItemType.objects.filter(lab=lab)}
    builder = DemoStorage(lab, owner)
    builder.fill_minus_80(item_types, colleagues)
    builder.fill_minus_20(item_types)
    builder.fill_dewar(item_types, colleagues)
    builder.fill_cabinet(item_types)
    builder.add_private_box(colleagues)
    for scanned_text in catalogue.PENDING_SCANS:
        PendingScan.objects.create(lab=lab, scanned_by=owner, scanned_text=scanned_text)
    return lab, owner


def add_colleagues(lab):
    """A few lab members with roles, and a project group with a subgroup."""
    roles = {
        role.built_in_key: role for role in Role.objects.filter(lab=lab, built_in_key__in=BUILT_IN_ROLES)
    }
    cancer_project = Group.objects.create(lab=lab, name="Cancer project")
    organoid_team = Group.objects.create(lab=lab, name="Organoid team", parent=cancer_project)
    colleagues = {}
    for person in catalogue.COLLEAGUES:
        user = User.objects.create_user(email=person["email"], display_name=person["display_name"], lab=lab)
        Grant.objects.create(lab=lab, user=user, role=roles[person["role"]], scope_type=Grant.SCOPE_LAB)
        colleagues[person["role"]] = user
    Membership.objects.create(user=colleagues["researcher"], group=organoid_team)
    Membership.objects.create(user=colleagues["trainee"], group=cancer_project)
    colleagues["organoid_team"] = organoid_team
    return colleagues


class DemoStorage:
    def __init__(self, lab, owner):
        self.lab = lab
        self.owner = owner
        self.today = timezone.localdate()

    def add(self, name, box=None, slot=None, **fields):
        row, column = slot if slot else (None, None)
        fields.setdefault("owner", self.owner)
        return create_item(
            lab=self.lab,
            actor=self.owner,
            name=name,
            storage_node=box,
            slot_row=row,
            slot_column=column,
            **fields,
        )

    def box(self, parent, name, size=9):
        return create_storage_node(
            lab=self.lab, actor=self.owner, parent=parent, name=name, kind="box", rows=size, columns=size
        )

    @staticmethod
    def slot(position, columns=9):
        """The n-th slot of a box, reading across rows: 0 → A1, 9 → B1. Rows and columns count from 1."""
        return position // columns + 1, position % columns + 1

    def first_racks(self, unit, count):
        return list(
            StorageNode.objects.filter(path__startswith=unit.path, kind="rack").order_by("id")[:count]
        )

    def fill_minus_80(self, item_types, colleagues):
        freezer = create_from_starter_template(
            lab=self.lab, actor=self.owner, template_key="upright_minus_80", unit_name="Freezer A (−80 °C)"
        )
        rack_a, rack_b = self.first_racks(freezer, 2)
        plasmid_box = self.box(rack_a, "Plasmids GB-014")
        glycerol_box = self.box(rack_a, "Glycerol stocks GB-015")
        antibody_box = self.box(rack_b, "Antibodies", size=10)

        for position, (name, resistance, insert) in enumerate(catalogue.PLASMIDS):
            owner = colleagues["researcher"] if position % 3 == 0 else self.owner
            self.add(
                name,
                plasmid_box,
                self.slot(position),
                item_type=item_types["plasmid"],
                concentration=f"{100 + 25 * (position % 4)} ng/µL",
                field_values={"resistance": resistance, "insert": insert, "backbone": name.split("-")[0]},
                owner=owner,
            )

        for position, name in enumerate(catalogue.GLYCEROL_STOCKS):
            self.add(
                name,
                glycerol_box,
                self.slot(position),
                item_type=item_types["sample"],
                field_values={"source": "Glycerol stock, 25 %"},
            )

        for position, (name, host, target, dilution, lot, days_left) in enumerate(catalogue.ANTIBODIES):
            self.add(
                name,
                antibody_box,
                (1, position + 1),
                item_type=item_types["antibody"],
                lot_number=lot,
                lot_vendor="Abcam",
                quantity="100",
                quantity_unit="µL",
                low_stock_threshold="20",
                expiry_date=self.today + timedelta(days=days_left),
                field_values={"host": host, "target": target, "dilution": dilution},
            )

        # Some history, so the dashboard has something to show.
        taken = self.add(
            "Anti-GAPDH working stock",
            antibody_box,
            (2, 1),
            item_type=item_types["antibody"],
            quantity="15",
            quantity_unit="µL",
            low_stock_threshold="20",
        )
        custody.take_out(item=taken, actor=self.owner)

    def fill_minus_20(self, item_types):
        freezer = create_from_starter_template(
            lab=self.lab, actor=self.owner, template_key="minus_20", unit_name="Freezer B (−20 °C)"
        )
        shelf = StorageNode.objects.filter(parent=freezer).order_by("sort_order").first()
        primer_pouch = create_storage_node(
            lab=self.lab, actor=self.owner, parent=shelf, name="Primer bag", kind="pouch"
        )
        for name, sequence in catalogue.PRIMERS:
            self.add(
                name,
                primer_pouch,
                item_type=item_types["oligo"],
                concentration="100 µM",
                field_values={"sequence": sequence},
            )

    def fill_dewar(self, item_types, colleagues):
        dewar = create_from_starter_template(
            lab=self.lab, actor=self.owner, template_key="ln2_dewar", unit_name="Liquid nitrogen dewar"
        )
        (canister,) = self.first_racks(dewar, 1)
        cell_box = self.box(canister, "Cell lines")
        next_row = 1
        for name, passage, aliquots in catalogue.CELL_LINES:
            stock = self.add(
                f"{name} P{passage}",
                cell_box,
                (next_row, 1),
                item_type=item_types["cell_line"],
                field_values={
                    "passage": str(passage),
                    "species": "Mouse" if "3T3" in name else "Human",
                    "mycoplasma_tested": (self.today - timedelta(days=40)).isoformat(),
                },
                owner=colleagues["technician"],
            )
            split_into_aliquots(
                source_item=stock,
                actor=self.owner,
                how_many=aliquots,
                storage_node=cell_box,
                starting_slot=(next_row, 2),
            )
            next_row += 1

    def fill_cabinet(self, item_types):
        cabinet = create_from_starter_template(
            lab=self.lab, actor=self.owner, template_key="chemical_cabinet", unit_name="Chemical cabinet"
        )
        top_shelf, second_shelf = list(StorageNode.objects.filter(parent=cabinet).order_by("sort_order")[:2])
        for name, quantity, unit, low_at, cas, hazard in catalogue.CHEMICALS:
            self.add(
                name,
                top_shelf,
                item_type=item_types["chemical"],
                quantity=quantity,
                quantity_unit=unit,
                low_stock_threshold=low_at,
                field_values={"cas_number": cas, "hazard": hazard} if hazard else {"cas_number": cas},
            )
        for name, quantity, unit, low_at in catalogue.CONSUMABLES:
            self.add(
                name,
                second_shelf,
                item_type=item_types["consumable"],
                quantity=quantity,
                quantity_unit=unit,
                low_stock_threshold=low_at,
            )

    def add_private_box(self, colleagues):
        """A box only the organoid team can see: everyone else sees "Private box (3 items)"."""
        freezer = StorageNode.objects.get(lab=self.lab, name="Freezer A (−80 °C)")
        _, rack_b = self.first_racks(freezer, 2)
        box = create_storage_node(
            lab=self.lab,
            actor=self.owner,
            parent=rack_b,
            name="Organoid team",
            kind="box",
            rows=9,
            columns=9,
            owner_group=colleagues["organoid_team"],
        )
        change_visibility(
            node=box, visibility="groups", visible_groups=[colleagues["organoid_team"]], actor=self.owner
        )
        for position, name in enumerate(
            ["Colon organoid line 3", "Colon organoid line 7", "Organoid medium aliquot"]
        ):
            self.add(name, box, (1, position + 1), owner=colleagues["researcher"])
