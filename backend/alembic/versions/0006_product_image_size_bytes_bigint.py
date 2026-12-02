"""Align product image size with the SQL schema's BIGINT column."""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect


revision = "0006_image_size_bigint"
down_revision = "0005_legacy_schema_alignment"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    columns = inspect(bind).get_columns("product_images")
    size_column = next(column for column in columns if column["name"] == "size_bytes")
    if not isinstance(size_column["type"], sa.BigInteger):
        op.alter_column(
            "product_images",
            "size_bytes",
            existing_type=sa.Integer(),
            type_=sa.BigInteger(),
            existing_nullable=False,
        )


def downgrade() -> None:
    # Keep BIGINT on downgrade to avoid truncating large stored file sizes.
    pass
