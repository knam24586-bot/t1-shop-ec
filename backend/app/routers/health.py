"""Small readiness endpoint for checking the API-to-MySQL connection."""
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.session import get_db

router = APIRouter(tags=["health"])
logger = logging.getLogger("t1shop.database")

_REQUIRED_TABLES = {
    "users",
    "categories",
    "products",
    "product_variants",
    "carts",
    "cart_items",
    "orders",
    "order_items",
}

_DB_ERROR_DETAILS = {
    1044: "MySQL từ chối quyền truy cập database; kiểm tra quyền của DB_USER.",
    1045: "MySQL từ chối đăng nhập; kiểm tra DB_USER và DB_PASSWORD trong backend/.env.",
    1049: "Không tìm thấy database; kiểm tra DB_NAME và chạy backend/sql/init.sql nếu cần.",
    2002: "Không kết nối được MySQL; kiểm tra MySQL Server, DB_HOST và DB_PORT.",
    2003: "Không kết nối được MySQL; kiểm tra MySQL Server, DB_HOST và DB_PORT.",
}


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Return ready only after a real query succeeds against the configured database."""
    try:
        db.execute(text("SELECT 1"))
        existing_tables = set(inspect(db.connection()).get_table_names())
    except SQLAlchemyError as exc:
        original_error = getattr(exc, "orig", None)
        error_code = None
        if original_error is not None and getattr(original_error, "args", None):
            candidate = original_error.args[0]
            if isinstance(candidate, int):
                error_code = candidate
        logger.error("Database health check failed; MySQL error code=%s", error_code)
        detail = (
            _DB_ERROR_DETAILS.get(error_code)
            if error_code is not None
            else None
        )
        if detail is None:
            detail = "MySQL chưa sẵn sàng; kiểm tra backend/.env và log của backend."
        raise HTTPException(status_code=503, detail=detail) from exc

    missing_tables = sorted(_REQUIRED_TABLES - existing_tables)
    if missing_tables:
        logger.error("Database schema is incomplete; missing tables=%s", missing_tables)
        raise HTTPException(
            status_code=503,
            detail=(
                "MySQL đã kết nối nhưng schema chưa đầy đủ. "
                f"Thiếu bảng: {', '.join(missing_tables)}. Chạy python -m app.db.bootstrap."
            ),
        )
    return {"status": "ok", "database": "connected"}
