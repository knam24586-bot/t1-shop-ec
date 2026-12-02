"""Idempotent local seed data for the T1 Shop MVP."""
from __future__ import annotations

from decimal import Decimal
from pathlib import Path
from urllib.parse import quote

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.passwords import hash_password
from app.db.session import SessionLocal
from app.models.category import Category
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.user import User
from app.models.variant import ProductVariant


SAMPLE_PRODUCT_COUNT = 100
_PROJECT_ROOT = Path(__file__).resolve().parents[3]
_PRODUCT_ASSETS = _PROJECT_ROOT / "frontend" / "assets" / "images" / "products"
_SAMPLE_GROUPS = (
    {
        "category_slug": "gaming-peripherals",
        "category_name": "Thiết bị gaming",
        "count": 30,
        "base_price": 390_000,
        "price_step": 85_000,
        "variants": ("color", ("Đen", "Trắng")),
        "products": (
            ("Tay cầm gaming không dây", "GP11_PRD3 1.png", "Kết nối USB hoặc không dây, tương thích PC và thiết bị chơi game."),
            ("Tay cầm chơi game", "image 57.png", "Thiết kế công thái học, nút bấm nhạy và dễ thao tác."),
            ("Tay cầm chơi game", "image 58.png", "Thiết kế công thái học, nút bấm nhạy và dễ thao tác."),
            ("Tay cầm chơi game", "image 59.png", "Thiết kế công thái học, nút bấm nhạy và dễ thao tác."),
            ("Tay cầm chơi game", "image 61.png", "Thiết kế công thái học, nút bấm nhạy và dễ thao tác."),
            ("Tay cầm chơi game", "image 63.png", "Thiết kế công thái học, nút bấm nhạy và dễ thao tác."),
            ("Tay cầm gaming màu đỏ", "Frame 611.png", "Tay cầm có dây, phù hợp cho PC và các buổi chơi game tại nhà."),
            ("Bàn phím cơ RGB", "Frame 612.png", "Bàn phím gaming có đèn RGB, bố cục gọn và phím bấm rõ."),
            ("Bộ tản nhiệt RGB", "Frame 610.png", "Bộ tản nhiệt RGB dành cho cấu hình máy tính chơi game."),
            ("Loa Bluetooth JBL", "Frame 694.png", "Loa di động cho góc giải trí và chơi game."),
        ),
    },
    {
        "category_slug": "gaming-computers",
        "category_name": "Máy tính & thiết bị stream",
        "count": 20,
        "base_price": 1_250_000,
        "price_step": 465_000,
        "variants": ("color", ("Đen", "Trắng")),
        "products": (
            ("Laptop gaming Lenovo IdeaPad", "ideapad-gaming-3i-01-500x500 1.png", "Laptop phục vụ học tập, làm việc và chơi game; cấu hình cụ thể xem theo mẫu."),
            ("Màn hình gaming MSI", "Frame 613.png", "Màn hình gaming viền mỏng dành cho góc máy tính cá nhân."),
            ("Ghế gaming", "Frame 614.png", "Ghế ngồi cho góc chơi game và làm việc tại nhà."),
            ("Camera stream Canon EOS", "eos-250d-03-500x500 1.png", "Camera hỗ trợ ghi hình và phát trực tiếp nội dung."),
        ),
    },
    {
        "category_slug": "jackets",
        "category_name": "Áo khoác đội tuyển",
        "count": 25,
        "base_price": 690_000,
        "price_step": 55_000,
        "variants": ("size", ("S", "M", "L", "XL")),
        "products": (
            ("Áo khoác T1 reversible", "698717_Z8A1X_3475_001_100_0000_Light-Reversible-quilted-satin-jacket 1.png", "Áo khoác hai mặt phong cách thể thao, phù hợp mặc hằng ngày."),
            ("Áo khoác T1 màu đỏ", "Frame 605.png", "Áo khoác nhẹ phong cách esports, có nhiều kích cỡ."),
        ),
    },
    {
        "category_slug": "footwear",
        "category_name": "Giày thể thao",
        "count": 10,
        "base_price": 1_190_000,
        "price_step": 120_000,
        "variants": ("size", ("38", "39", "40", "41", "42")),
        "products": (
            ("Giày đá bóng Adidas Copa Sense", "Copa_Sense 1.png", "Giày đá bóng đế sân cỏ, chọn kích cỡ theo bảng size."),
        ),
    },
    {
        "category_slug": "accessories",
        "category_name": "Phụ kiện & Đồ lưu niệm",
        "count": 15,
        "base_price": 290_000,
        "price_step": 65_000,
        "variants": ("color", ("Đen", "Đỏ")),
        "products": (
            ("Túi du lịch thể thao", "Frame 606.png", "Túi đựng phụ kiện và đồ cá nhân khi đi học, đi làm hoặc du lịch."),
            ("Mô hình xe đua Mercedes", "New-Mercedes-Benz-Gtr-Licensed-Ride-on-Car-Kids-Electric-Toy-Car 1.png", "Mô hình xe sưu tầm dành cho người hâm mộ xe thể thao."),
        ),
    },
)

_COLOR_CODES = {"Đen": "BLK", "Trắng": "WHT", "Đỏ": "RED"}


def seed_sample_products(db: Session, count: int = SAMPLE_PRODUCT_COUNT) -> int:
    """Insert deterministic, fully populated sample products without duplicates."""
    if count < 0:
        raise ValueError("count must be zero or greater")

    categories: dict[str, Category] = {}
    for group in _SAMPLE_GROUPS:
        category = db.scalar(
            select(Category).where(Category.slug == group["category_slug"])
        )
        if category is None:
            category = Category(
                name=group["category_name"],
                slug=group["category_slug"],
                status="Active",
            )
            db.add(category)
            db.flush()
        categories[group["category_slug"]] = category

    catalog: list[dict[str, object]] = []
    for group in _SAMPLE_GROUPS:
        for _ in range(group["count"]):
            catalog.append(group)

    inserted = 0
    for number, group in enumerate(catalog[:count], start=1):
        slug = f"sample-t1-{number:03d}"
        if db.scalar(select(Product.id).where(Product.slug == slug)) is not None:
            continue

        product_type = group["products"][(number - 1) % len(group["products"])]
        label, asset_name, details = product_type
        asset = _PRODUCT_ASSETS / asset_name
        if not asset.is_file():
            raise FileNotFoundError(f"Sample product image is missing: {asset}")
        relative_image_url = "../assets/images/products/" + quote(asset.name, safe="-._~")

        variant_kind, options = group["variants"]
        if variant_kind == "size":
            variant_options = [(None, option) for option in options]
        else:
            variant_options = [(option, None) for option in options]

        base_price = int(group["base_price"])
        price = Decimal(base_price + ((number - 1) % 8) * int(group["price_step"]))
        variant_stock = [8 + ((number + position * 5) % 18) for position in range(len(variant_options))]
        total_stock = sum(variant_stock)
        product = Product(
            category_id=categories[group["category_slug"]].id,
            name=f"{label} - Mẫu #{number:03d}",
            slug=slug,
            description=(
                f"{details} Sản phẩm dữ liệu mẫu T1 Shop, mã SP-{number:03d}. "
                "Thông tin dùng để trình diễn danh sách, bộ lọc, chi tiết và giỏ hàng."
            ),
            price=price,
            rating=Decimal(f"{4 + (number % 11) / 10:.1f}"),
            stock=total_stock,
            image_url=relative_image_url,
            status="Published",
            store_id=None,
        )
        db.add(product)
        db.flush()

        variants: list[ProductVariant] = []
        for position, ((color, size), stock) in enumerate(
            zip(variant_options, variant_stock), start=1
        ):
            option_code = _COLOR_CODES.get(color, size or "ONE")
            variants.append(
                ProductVariant(
                    product_id=product.id,
                    sku=f"T1S{number:03d}-{option_code}-{position:02d}",
                    price=price,
                    color=color,
                    size=size,
                    stock=stock,
                    status="ACTIVE",
                )
            )
        db.add_all(variants)
        db.add(
            ProductImage(
                product_id=product.id,
                variant_id=None,
                is_primary=True,
                url=relative_image_url,
                filename=asset.name,
                content_type="image/png",
                size_bytes=asset.stat().st_size,
            )
        )
        inserted += 1

    db.flush()
    return inserted


def seed_demo_data(db: Session) -> None:
    """Create demo records only when their stable identifiers are absent."""
    category = db.scalar(
        select(Category).where(Category.slug == "mvp-demo-products")
    )
    if category is None:
        category = Category(
            name="Sản phẩm mẫu",
            slug="mvp-demo-products",
            status="Active",
        )
        db.add(category)
        db.flush()

    product = db.scalar(select(Product).where(Product.slug == "mvp-demo-product"))
    if product is None:
        product = Product(
            category_id=category.id,
            name="Sản phẩm mẫu T1 Shop",
            slug="mvp-demo-product",
            description="Sản phẩm được tạo tự động để kiểm tra luồng mua hàng.",
            price=Decimal("99000.00"),
            rating=Decimal("0.0"),
            stock=20,
            status="Published",
        )
        db.add(product)
        db.flush()

    variant = db.scalar(
        select(ProductVariant).where(ProductVariant.sku == "MVP-DEMO-001")
    )
    if variant is None:
        variant = ProductVariant(
            product_id=product.id,
            sku="MVP-DEMO-001",
            price=product.price,
            stock=20,
        )
        db.add(variant)

    email = settings.SEED_DEMO_USER_EMAIL.strip().lower()
    if settings.SEED_DEMO_USER_PASSWORD and email:
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            db.add(
                User(
                    full_name=settings.SEED_DEMO_USER_NAME.strip()
                    or "T1Shop Demo Customer",
                    email=email,
                    password_hash=hash_password(settings.SEED_DEMO_USER_PASSWORD),
                    role="CUSTOMER",
                    status="Active",
                )
            )

    seed_sample_products(db)


def main() -> None:
    with SessionLocal.begin() as db:
        seed_demo_data(db)
    print("Đã seed dữ liệu mẫu (nếu chưa tồn tại).")


if __name__ == "__main__":
    main()
