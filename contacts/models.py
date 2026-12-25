from django.db import models


class Contact(models.Model):
    first_name = models.CharField(max_length=80)
    last_name = models.CharField(max_length=80)


class Email(models.Model):
    pk = models.CompositePrimaryKey("contact_id", "address")
    contact = models.ForeignKey(
        Contact, on_delete=models.CASCADE, related_name="emails"
    )
    address = models.EmailField()
    position = models.PositiveIntegerField()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["contact", "position"],
                name="email_contact_position_uniq",
            ),
        ]
