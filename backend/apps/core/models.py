from django.conf import settings
from django.db import models


class Lab(models.Model):
    """One lab. A free install has exactly one; every record points to it.

    Keeping ``lab`` on every table from day one means multi-lab installs
    (a premium feature) need no data migration later.
    """

    name = models.CharField(max_length=200)
    require_two_factor = models.BooleanField(default=settings.REQUIRE_TWO_FACTOR_BY_DEFAULT)
    expiry_warning_days = models.PositiveSmallIntegerField(default=30)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    @classmethod
    def current(cls):
        """The lab for this install, or None before first-run setup."""
        return cls.objects.order_by("id").first()


class LabScopedModel(models.Model):
    """Base class for every record that belongs to a lab."""

    lab = models.ForeignKey(Lab, on_delete=models.CASCADE, related_name="+")

    class Meta:
        abstract = True
