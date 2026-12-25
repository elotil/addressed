from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("contacts", "0002_alter_email_contact"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunSQL(
                    sql=[
                        """
                        CREATE TABLE contacts_email_new (
                            contact_id bigint NOT NULL
                                REFERENCES contacts_contact(id)
                                DEFERRABLE INITIALLY DEFERRED,
                            address varchar(254) NOT NULL,
                            position integer NOT NULL
                                CHECK (position >= 0),
                            PRIMARY KEY (contact_id, address),
                            CONSTRAINT email_contact_position_uniq
                                UNIQUE (contact_id, position)
                        );
                        """,
                        """
                        INSERT INTO contacts_email_new (
                            contact_id, address, position
                        )
                        SELECT contact_id, address, id
                        FROM contacts_email;
                        """,
                        """
                        DROP TABLE contacts_email;
                        """,
                        """
                        ALTER TABLE contacts_email_new
                        RENAME TO contacts_email;
                        """,
                    ],
                ),
            ],
            state_operations=[
                migrations.RemoveField(
                    model_name="email",
                    name="id",
                ),
                migrations.AddField(
                    model_name="email",
                    name="pk",
                    field=models.CompositePrimaryKey(
                        "contact_id",
                        "address",
                        blank=True,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                migrations.AddField(
                    model_name="email",
                    name="position",
                    field=models.PositiveIntegerField(),
                ),
                migrations.AddConstraint(
                    model_name="email",
                    constraint=models.UniqueConstraint(
                        fields=("contact", "position"),
                        name="email_contact_position_uniq",
                    ),
                ),
                migrations.AlterModelOptions(
                    name="email",
                    options={"ordering": ["position"]},
                ),
            ],
        ),
    ]
