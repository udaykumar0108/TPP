
"""add companies and link hr profiles

Revision ID: 0bc318bf720f
Revises: e7495113e746
"""

from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0bc318bf720f"
down_revision: Union[str, Sequence[str], None] = "e7495113e746"
branch_labels = None
depends_on = None


company_status = postgresql.ENUM(
    "PENDING_APPROVAL",
    "APPROVED",
    "REJECTED",
    "DISABLED",
    name="company_status",
    create_type=False
)


def upgrade() -> None:

    bind = op.get_bind()

    # 1. Create PostgreSQL enum.
    company_status.create(bind, checkfirst=True)

    # 2. Create companies table.
    op.create_table(
        "companies",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("company_name", sa.String(255), nullable=False),
        sa.Column("website", sa.String(255), nullable=False),
        sa.Column("industry", sa.String(150), nullable=False),
        sa.Column("company_size", sa.String(100), nullable=True),
        sa.Column("headquarters", sa.String(255), nullable=False),
        sa.Column("country", sa.String(100), nullable=False),
        sa.Column("verification_document", sa.String(500), nullable=True),
        sa.Column("status", company_status, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False
        )
    )

    op.create_index(
        "ix_companies_company_name",
        "companies",
        ["company_name"]
    )

    op.create_index(
        "ix_companies_id",
        "companies",
        ["id"]
    )

    # 3. Add company_id as nullable temporarily.
    op.add_column(
        "hr_profiles",
        sa.Column("company_id", sa.Integer(), nullable=True)
    )

    op.create_index(
        "ix_hr_profiles_company_id",
        "hr_profiles",
        ["company_id"]
    )

    # 4. Create a named foreign key.
    op.create_foreign_key(
        "fk_hr_profiles_company_id_companies",
        "hr_profiles",
        "companies",
        ["company_id"],
        ["id"],
        ondelete="RESTRICT"
    )

    # 5. Define temporary SQLAlchemy table objects.
    hr_table = sa.table(
        "hr_profiles",
        sa.column("id", sa.Integer()),
        sa.column("company_name", sa.String()),
        sa.column("website", sa.String()),
        sa.column("industry", sa.String()),
        sa.column("company_size", sa.String()),
        sa.column("headquarters", sa.String()),
        sa.column("country", sa.String()),
        sa.column("verification_document", sa.String()),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("company_id", sa.Integer())
    )

    companies_table = sa.table(
        "companies",
        sa.column("id", sa.Integer()),
        sa.column("company_name", sa.String()),
        sa.column("website", sa.String()),
        sa.column("industry", sa.String()),
        sa.column("company_size", sa.String()),
        sa.column("headquarters", sa.String()),
        sa.column("country", sa.String()),
        sa.column("verification_document", sa.String()),
        sa.column("status", company_status),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("updated_at", sa.DateTime(timezone=True))
    )

    # 6. Copy existing HR company information before dropping old columns.
    existing_profiles = bind.execute(
        sa.select(hr_table)
    ).mappings().all()

    company_cache = {}

    for profile in existing_profiles:

        company_name = profile["company_name"]

        website = profile["website"] or "Not provided"
        industry = profile["industry"] or "Not provided"
        headquarters = profile["headquarters"] or "Not provided"
        country = profile["country"] or "Not provided"

        company_key = (
            company_name.strip().casefold(),
            website.strip().casefold().rstrip("/")
        )

        if company_key in company_cache:

            company_id = company_cache[company_key]

            # Preserve a document if an earlier matching profile had none.
            if profile["verification_document"]:
                bind.execute(
                    sa.update(companies_table)
                    .where(companies_table.c.id == company_id)
                    .where(
                        companies_table.c.verification_document.is_(None)
                    )
                    .values(
                        verification_document=profile[
                            "verification_document"
                        ]
                    )
                )

        else:

            created_at = (
                profile["created_at"]
                or datetime.now(timezone.utc)
            )

            result = bind.execute(
                sa.insert(companies_table)
                .values(
                    company_name=company_name,
                    website=website,
                    industry=industry,
                    company_size=profile["company_size"],
                    headquarters=headquarters,
                    country=country,
                    verification_document=profile[
                        "verification_document"
                    ],
                    status="PENDING_APPROVAL",
                    created_at=created_at,
                    updated_at=datetime.now(timezone.utc)
                )
                .returning(companies_table.c.id)
            )

            company_id = result.scalar_one()
            company_cache[company_key] = company_id

        # 7. Link the HR profile to its company.
        bind.execute(
            sa.update(hr_table)
            .where(hr_table.c.id == profile["id"])
            .values(company_id=company_id)
        )

    # 8. Make company_id mandatory after backfilling.
    op.alter_column(
        "hr_profiles",
        "company_id",
        existing_type=sa.Integer(),
        nullable=False
    )

    # 9. Remove old company fields only after successful data transfer.
    op.drop_column("hr_profiles", "company_name")
    op.drop_column("hr_profiles", "company_size")
    op.drop_column("hr_profiles", "industry")
    op.drop_column("hr_profiles", "verification_document")
    op.drop_column("hr_profiles", "country")
    op.drop_column("hr_profiles", "headquarters")
    op.drop_column("hr_profiles", "website")


def downgrade() -> None:

    bind = op.get_bind()

    # 1. Restore the old HR company columns.
    op.add_column(
        "hr_profiles",
        sa.Column("company_name", sa.String(255), nullable=True)
    )

    op.add_column(
        "hr_profiles",
        sa.Column("website", sa.String(255), nullable=True)
    )

    op.add_column(
        "hr_profiles",
        sa.Column("industry", sa.String(150), nullable=True)
    )

    op.add_column(
        "hr_profiles",
        sa.Column("company_size", sa.String(100), nullable=True)
    )

    op.add_column(
        "hr_profiles",
        sa.Column("headquarters", sa.String(255), nullable=True)
    )

    op.add_column(
        "hr_profiles",
        sa.Column("country", sa.String(100), nullable=True)
    )

    op.add_column(
        "hr_profiles",
        sa.Column("verification_document", sa.String(500), nullable=True)
    )

    hr_table = sa.table(
        "hr_profiles",
        sa.column("id", sa.Integer()),
        sa.column("company_id", sa.Integer()),
        sa.column("company_name", sa.String()),
        sa.column("website", sa.String()),
        sa.column("industry", sa.String()),
        sa.column("company_size", sa.String()),
        sa.column("headquarters", sa.String()),
        sa.column("country", sa.String()),
        sa.column("verification_document", sa.String())
    )

    companies_table = sa.table(
        "companies",
        sa.column("id", sa.Integer()),
        sa.column("company_name", sa.String()),
        sa.column("website", sa.String()),
        sa.column("industry", sa.String()),
        sa.column("company_size", sa.String()),
        sa.column("headquarters", sa.String()),
        sa.column("country", sa.String()),
        sa.column("verification_document", sa.String())
    )

    # 2. Restore company information to every HR profile.
    rows = bind.execute(
        sa.select(
            hr_table.c.id,
            companies_table.c.company_name,
            companies_table.c.website,
            companies_table.c.industry,
            companies_table.c.company_size,
            companies_table.c.headquarters,
            companies_table.c.country,
            companies_table.c.verification_document
        ).select_from(
            hr_table.join(
                companies_table,
                hr_table.c.company_id == companies_table.c.id
            )
        )
    ).mappings().all()

    for row in rows:

        bind.execute(
            sa.update(hr_table)
            .where(hr_table.c.id == row["id"])
            .values(
                company_name=row["company_name"],
                website=row["website"],
                industry=row["industry"],
                company_size=row["company_size"],
                headquarters=row["headquarters"],
                country=row["country"],
                verification_document=row["verification_document"]
            )
        )

    # 3. Restore original company_name constraint.
    op.alter_column(
        "hr_profiles",
        "company_name",
        existing_type=sa.String(255),
        nullable=False
    )

    # 4. Remove relationship.
    op.drop_constraint(
        "fk_hr_profiles_company_id_companies",
        "hr_profiles",
        type_="foreignkey"
    )

    op.drop_index(
        "ix_hr_profiles_company_id",
        table_name="hr_profiles"
    )

    op.drop_column("hr_profiles", "company_id")

    # 5. Remove companies table and enum.
    op.drop_index("ix_companies_id", table_name="companies")
    op.drop_index(
        "ix_companies_company_name",
        table_name="companies"
    )

    op.drop_table("companies")

    company_status.drop(bind, checkfirst=True)
