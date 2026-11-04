from django.apps import AppConfig
from django.db.models.signals import post_migrate


def add_missing_built_in_templates(sender, **kwargs):
    """Labs set up before a new built-in template existed get it on the next upgrade."""
    from apps.core.models import Lab
    from apps.labels.built_in_templates import create_built_in_label_templates

    for lab in Lab.objects.all():
        create_built_in_label_templates(lab)


class LabelsConfig(AppConfig):
    name = "apps.labels"
    label = "labels"

    def ready(self):
        post_migrate.connect(add_missing_built_in_templates, sender=self)
