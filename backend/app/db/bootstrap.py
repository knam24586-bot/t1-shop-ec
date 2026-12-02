"""Apply database migrations and then seed local demo data."""
from __future__ import annotations
from app.db.session import SessionLocal
from app.db.seed import seed_demo_data

from pathlib import Path
import sys

import importlib

command = importlib.import_module("alembic.command")
Config = getattr(importlib.import_module("alembic.config"), "Config")


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")

    backend_dir = Path(__file__).resolve().parents[2]
    config = Config(str(backend_dir / "alembic.ini"))
    config.set_main_option("script_location", str(backend_dir / "alembic"))

    print("Đang nâng cấp schema database bằng Alembic...")
    command.upgrade(config, "head")

    print("Đang thêm dữ liệu mẫu...")
    with SessionLocal.begin() as db:
        seed_demo_data(db)
    print("Khởi tạo database hoàn tất.")


if __name__ == "__main__":
    main()
