"""Align the existing Workbench schema with the live SQLAlchemy models.

This revision preserves legacy columns and tables. Missing model columns are
added and recoverable product/order snapshots are backfilled before constraints
are tightened.
"""
from __future__ import annotations

from alembic import op
from sqlalchemy import inspect, text


revision = "0005_legacy_schema_alignment"
down_revision = "0004_admin_audit_tables"
branch_labels = None
depends_on = None


def _quote(identifier: str) -> str:
    return "`" + identifier.replace("`", "``") + "`"


def _tables(bind) -> set[str]:
    return set(inspect(bind).get_table_names())


def _columns(bind, table_name: str) -> set[str]:
    if table_name not in _tables(bind):
        return set()
    return {column["name"] for column in inspect(bind).get_columns(table_name)}


def _column_is_generated(bind, table_name: str, column_name: str) -> bool:
    if bind.dialect.name != "mysql":
        return False
    row = bind.execute(
        text(
            "SELECT EXTRA FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table "
            "AND COLUMN_NAME = :column"
        ),
        {"table": table_name, "column": column_name},
    ).first()
    return bool(row and "GENERATED" in (row[0] or "").upper())


def _make_generated_column_writable(
    bind, table_name: str, column_name: str, temporary_name: str, definition: str
) -> None:
    """Replace a legacy generated value with a normal column, preserving rows."""
    if bind.dialect.name != "mysql":
        return
    columns = _columns(bind, table_name)
    if column_name not in columns:
        if temporary_name in columns:
            bind.execute(
                text(
                    f"ALTER TABLE {_quote(table_name)} CHANGE COLUMN "
                    f"{_quote(temporary_name)} {_quote(column_name)} {definition}"
                )
            )
        return
    if _column_is_generated(bind, table_name, column_name):
        # MySQL does not allow updating a generated column. Copy its evaluated
        # value first, then replace it with a writable column. The temporary
        # name also makes a retry safe if DDL is interrupted between steps.
        if temporary_name not in _columns(bind, table_name):
            bind.execute(
                text(
                    f"ALTER TABLE {_quote(table_name)} ADD COLUMN "
                    f"{_quote(temporary_name)} DECIMAL(14,2) NULL"
                )
            )
        bind.execute(
            text(
                f"UPDATE {_quote(table_name)} SET { _quote(temporary_name) } = "
                f"{_quote(column_name)} WHERE { _quote(temporary_name) } IS NULL"
            )
        )
        bind.execute(
            text(
                f"ALTER TABLE {_quote(table_name)} DROP COLUMN "
                f"{_quote(column_name)}"
            )
        )
        bind.execute(
            text(
                f"ALTER TABLE {_quote(table_name)} CHANGE COLUMN "
                f"{_quote(temporary_name)} {_quote(column_name)} {definition}"
            )
        )


def _add_column(bind, table_name: str, column_name: str, definition: str) -> bool:
    if column_name in _columns(bind, table_name):
        return False
    bind.execute(
        text(
            f"ALTER TABLE {_quote(table_name)} ADD COLUMN "
            f"{_quote(column_name)} {definition}"
        )
    )
    return True


def _ensure_index(bind, table_name: str, name: str, columns: tuple[str, ...]) -> None:
    if not set(columns).issubset(_columns(bind, table_name)):
        return
    if any(index.get("name") == name for index in inspect(bind).get_indexes(table_name)):
        return
    column_sql = ", ".join(_quote(column) for column in columns)
    bind.execute(
        text(f"CREATE INDEX {_quote(name)} ON {_quote(table_name)} ({column_sql})")
    )


def _ensure_unique(bind, table_name: str, name: str, columns: tuple[str, ...]) -> None:
    expected = set(columns)
    inspector = inspect(bind)
    constraints = inspector.get_unique_constraints(table_name)
    indexes = inspector.get_indexes(table_name)
    if any(set(item.get("column_names") or ()) == expected for item in constraints):
        return
    if any(
        item.get("unique") and set(item.get("column_names") or ()) == expected
        for item in indexes
    ):
        return
    columns_sql = ", ".join(_quote(column) for column in columns)
    bind.execute(
        text(
            f"ALTER TABLE {_quote(table_name)} ADD CONSTRAINT {_quote(name)} "
            f"UNIQUE ({columns_sql})"
        )
    )


def _ensure_foreign_key(
    bind,
    table_name: str,
    columns: tuple[str, ...],
    referred_table: str,
    referred_columns: tuple[str, ...],
    name: str,
    ondelete: str,
) -> None:
    if not set(columns).issubset(_columns(bind, table_name)):
        return
    if not set(referred_columns).issubset(_columns(bind, referred_table)):
        return
    for fk in inspect(bind).get_foreign_keys(table_name):
        if tuple(fk.get("constrained_columns") or ()) != columns:
            continue
        options = fk.get("options") or {}
        matches = (
            fk.get("referred_table") == referred_table
            and tuple(fk.get("referred_columns") or ()) == referred_columns
            and (options.get("ondelete") or "RESTRICT").upper() == ondelete.upper()
        )
        if matches:
            return
        if fk.get("name"):
            bind.execute(
                text(
                    f"ALTER TABLE {_quote(table_name)} DROP FOREIGN KEY "
                    f"{_quote(fk['name'])}"
                )
            )
    local_sql = ", ".join(_quote(column) for column in columns)
    remote_sql = ", ".join(_quote(column) for column in referred_columns)
    bind.execute(
        text(
            f"ALTER TABLE {_quote(table_name)} ADD CONSTRAINT {_quote(name)} "
            f"FOREIGN KEY ({local_sql}) REFERENCES {_quote(referred_table)} "
            f"({remote_sql}) ON DELETE {ondelete} ON UPDATE CASCADE"
        )
    )


def upgrade() -> None:
    bind = op.get_bind()
    tables = _tables(bind)

    # Fields absent from the older products/categories/cart tables.
    added_product_price = _add_column(bind, "products", "price", "DECIMAL(12,2) NULL")
    _add_column(bind, "products", "rating", "DECIMAL(2,1) NOT NULL DEFAULT 0.0")
    added_product_stock = _add_column(bind, "products", "stock", "INTEGER NOT NULL DEFAULT 0")
    _add_column(bind, "products", "image_url", "VARCHAR(500) NULL")
    _add_column(bind, "products", "store_id", "INTEGER NULL")
    _add_column(
        bind,
        "products",
        "updated_at",
        "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
    )
    _add_column(bind, "categories", "status", "VARCHAR(30) NOT NULL DEFAULT 'Active'")
    _add_column(
        bind,
        "categories",
        "updated_at",
        "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
    )
    _add_column(bind, "carts", "status", "VARCHAR(30) NOT NULL DEFAULT 'Active'")

    # Preserve variant-specific price/status columns already present in the
    # Workbench schema, and add them to databases created from older revisions.
    added_variant_price = _add_column(bind, "product_variants", "price", "DECIMAL(12,2) NULL")
    _add_column(bind, "product_variants", "status", "VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'")
    _add_column(
        bind,
        "product_variants",
        "created_at",
        "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP",
    )
    _add_column(
        bind,
        "product_variants",
        "updated_at",
        "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
    )

    # Keep historical recipient and price snapshots used by the existing DB.
    _add_column(bind, "orders", "recipient_name", "VARCHAR(150) NOT NULL DEFAULT ''")
    _add_column(bind, "orders", "recipient_phone", "VARCHAR(30) NOT NULL DEFAULT ''")
    _add_column(bind, "orders", "subtotal", "DECIMAL(12,2) NOT NULL DEFAULT 0.00")
    _add_column(bind, "orders", "shipping_fee", "DECIMAL(12,2) NOT NULL DEFAULT 0.00")
    _add_column(bind, "orders", "discount_amount", "DECIMAL(12,2) NOT NULL DEFAULT 0.00")
    _add_column(bind, "orders", "note", "VARCHAR(500) NULL")
    _add_column(bind, "order_items", "product_name", "VARCHAR(255) NOT NULL DEFAULT ''")
    _add_column(bind, "order_items", "sku", "VARCHAR(100) NULL")
    _add_column(bind, "order_items", "variant_description", "VARCHAR(255) NULL")
    _add_column(bind, "order_items", "image_url", "VARCHAR(500) NULL")
    _add_column(bind, "product_images", "variant_id", "INTEGER NULL")
    _add_column(bind, "product_images", "is_primary", "BOOLEAN NOT NULL DEFAULT 0")
    _add_column(bind, "users", "role", "VARCHAR(50) NOT NULL DEFAULT 'CUSTOMER'")
    _add_column(
        bind,
        "users",
        "updated_at",
        "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
    )

    # The Workbench schema used a generated total_price, which cannot be
    # written by the order API. Convert it before any backfill/update below.
    _make_generated_column_writable(
        bind, "orders", "total_price", "_migration_total_price", "DECIMAL(12,2) NULL"
    )
    _make_generated_column_writable(
        bind, "order_items", "line_total", "_migration_line_total", "DECIMAL(14,2) NULL"
    )

    # Recover base product values from the legacy variant/image/order snapshots.
    if added_product_price:
        bind.execute(
            text(
                "UPDATE products p SET p.price = ("
                "SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.id) "
                "WHERE EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id)"
            )
        )
        bind.execute(
            text(
                "UPDATE products p SET p.price = ("
                "SELECT MAX(oi.unit_price) FROM order_items oi WHERE oi.product_id = p.id) "
                "WHERE p.price IS NULL AND EXISTS "
                "(SELECT 1 FROM order_items oi WHERE oi.product_id = p.id)"
            )
        )
        unresolved = bind.execute(
            text("SELECT id FROM products WHERE price IS NULL LIMIT 20")
        ).scalars().all()
        if unresolved:
            raise RuntimeError(
                "Migration dừng để tránh tự gán giá sai cho products.id: "
                + ", ".join(map(str, unresolved))
                + ". Hãy đặt giá sản phẩm hoặc thêm biến thể có giá rồi chạy lại."
            )

    if added_variant_price:
        bind.execute(
            text(
                "UPDATE product_variants v JOIN products p ON p.id = v.product_id "
                "SET v.price = p.price WHERE v.price IS NULL"
            )
        )
    bind.execute(text("UPDATE product_variants SET price = 0.00 WHERE price IS NULL"))
    bind.execute(
        text(
            "UPDATE products p SET p.stock = ("
            "SELECT COALESCE(SUM(v.stock), 0) FROM product_variants v "
            "WHERE v.product_id = p.id)"
        )
    )
    if "product_images" in tables:
        bind.execute(
            text(
                "UPDATE products p JOIN (SELECT product_id, MIN(url) AS url "
                "FROM product_images GROUP BY product_id) i ON i.product_id = p.id "
                "SET p.image_url = i.url WHERE p.image_url IS NULL"
            )
        )
    if {"roles", "user_roles"}.issubset(tables):
        role_columns = _columns(bind, "roles")
        if {"id", "role_code"}.issubset(role_columns):
            bind.execute(
                text(
                    "UPDATE users u JOIN user_roles ur ON ur.user_id = u.id "
                    "JOIN roles r ON r.id = ur.role_id "
                    "SET u.role = UPPER(r.role_code) "
                    "WHERE UPPER(r.role_code) IN ('CUSTOMER','ADMIN','VENDOR')"
                )
            )

    # Fill null legacy totals/snapshots before enforcing model nullability.
    bind.execute(
        text(
            "UPDATE orders SET total_price = GREATEST(0, subtotal + shipping_fee - discount_amount) "
            "WHERE total_price IS NULL"
        )
    )
    bind.execute(
        text(
            "UPDATE order_items oi LEFT JOIN products p ON p.id = oi.product_id "
            "LEFT JOIN product_variants v ON v.id = oi.variant_id "
            "SET oi.product_name = COALESCE(NULLIF(oi.product_name, ''), p.name, ''), "
            "oi.sku = COALESCE(oi.sku, v.sku), "
            "oi.variant_description = COALESCE(oi.variant_description, "
            "NULLIF(CONCAT_WS(' ', v.color, v.size), '')), "
            "oi.image_url = COALESCE(oi.image_url, p.image_url), "
            "oi.line_total = COALESCE(oi.line_total, oi.unit_price * oi.quantity)"
        )
    )

    # MySQL requires explicit MODIFY for the nullable legacy totals.
    bind.execute(text("ALTER TABLE products MODIFY COLUMN price DECIMAL(12,2) NOT NULL"))
    bind.execute(text("ALTER TABLE products MODIFY COLUMN rating DECIMAL(2,1) NOT NULL DEFAULT 0.0"))
    bind.execute(text("ALTER TABLE products MODIFY COLUMN stock INTEGER NOT NULL DEFAULT 0"))
    bind.execute(text("ALTER TABLE product_variants MODIFY COLUMN price DECIMAL(12,2) NOT NULL DEFAULT 0.00"))
    bind.execute(text("ALTER TABLE orders MODIFY COLUMN total_price DECIMAL(12,2) NOT NULL"))
    bind.execute(text("ALTER TABLE orders MODIFY COLUMN shipping_address VARCHAR(500) NOT NULL"))
    bind.execute(text("ALTER TABLE order_items MODIFY COLUMN line_total DECIMAL(14,2) NOT NULL"))

    _ensure_index(bind, "products", "ix_products_store_id", ("store_id",))
    _ensure_index(bind, "product_images", "ix_product_images_variant_id", ("variant_id",))
    _ensure_foreign_key(bind, "products", ("store_id",), "stores", ("id",), "fk_products_store_id_stores", "SET NULL")
    _ensure_foreign_key(bind, "product_variants", ("product_id",), "products", ("id",), "fk_product_variants_product", "CASCADE")
    _ensure_unique(bind, "product_variants", "uk_variants_product_id_id", ("product_id", "id"))
    _ensure_foreign_key(bind, "cart_items", ("variant_id",), "product_variants", ("id",), "fk_cart_items_variant", "CASCADE")
    _ensure_foreign_key(bind, "order_items", ("order_id",), "orders", ("id",), "fk_order_items_order", "CASCADE")
    _ensure_foreign_key(bind, "payments", ("order_id",), "orders", ("id",), "fk_payments_order", "CASCADE")
    _ensure_foreign_key(bind, "product_images", ("product_id",), "products", ("id",), "fk_product_images_product", "CASCADE")
    _ensure_foreign_key(
        bind,
        "product_images",
        ("product_id", "variant_id"),
        "product_variants",
        ("product_id", "id"),
        "fk_product_images_variant",
        "RESTRICT",
    )


def downgrade() -> None:
    # This migration intentionally preserves legacy data/columns; downgrade is
    # non-destructive and leaves the aligned schema in place.
    pass
