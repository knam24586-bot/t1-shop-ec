"""Register the admin audit models in the database schema.

Revision ID: 0004_admin_audit_tables
Revises: 0003_auth_identity
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0004_admin_audit_tables"
down_revision = "0003_auth_identity"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "admin_order_audit_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("order_code", sa.String(length=40), nullable=False),
        sa.Column("admin_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=50), nullable=False),
        sa.Column("previous_status", sa.String(length=30), nullable=True),
        sa.Column("new_status", sa.String(length=30), nullable=True),
        sa.Column("reason", sa.String(length=500), nullable=True),
        sa.Column("ip_address", sa.String(length=50), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["order_id"], ["orders.id"],
            name="fk_admin_order_audit_logs_order_id_orders",
            ondelete="CASCADE", onupdate="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["admin_id"], ["users.id"],
            name="fk_admin_order_audit_logs_admin_id_users",
            ondelete="RESTRICT", onupdate="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        mysql_engine="InnoDB",
        mysql_charset="utf8mb4",
        mysql_collate="utf8mb4_unicode_ci",
    )
    op.create_index("ix_admin_order_audit_logs_order_id", "admin_order_audit_logs", ["order_id"])
    op.create_index("ix_admin_order_audit_logs_order_code", "admin_order_audit_logs", ["order_code"])
    op.create_index("ix_admin_order_audit_logs_admin_id", "admin_order_audit_logs", ["admin_id"])
    op.create_index("ix_admin_order_audit_logs_action", "admin_order_audit_logs", ["action"])

    op.create_table(
        "admin_voucher_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("voucher_id", sa.Integer(), nullable=False),
        sa.Column("voucher_code", sa.String(length=50), nullable=False),
        sa.Column("admin_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=50), nullable=False),
        sa.Column("details", sa.String(length=500), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["voucher_id"], ["vouchers.id"],
            name="fk_admin_voucher_logs_voucher_id_vouchers",
            ondelete="CASCADE", onupdate="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["admin_id"], ["users.id"],
            name="fk_admin_voucher_logs_admin_id_users",
            ondelete="RESTRICT", onupdate="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        mysql_engine="InnoDB",
        mysql_charset="utf8mb4",
        mysql_collate="utf8mb4_unicode_ci",
    )
    op.create_index("ix_admin_voucher_logs_voucher_id", "admin_voucher_logs", ["voucher_id"])
    op.create_index("ix_admin_voucher_logs_voucher_code", "admin_voucher_logs", ["voucher_code"])
    op.create_index("ix_admin_voucher_logs_admin_id", "admin_voucher_logs", ["admin_id"])
    op.create_index("ix_admin_voucher_logs_action", "admin_voucher_logs", ["action"])


def downgrade() -> None:
    op.drop_table("admin_voucher_logs")
    op.drop_table("admin_order_audit_logs")
