# T1 Shop EC

Website thương mại điện tử dùng HTML, CSS, JavaScript thuần, backend FastAPI,
và MySQL cài trực tiếp trên máy.

## Công nghệ và cấu trúc

- Frontend: HTML, CSS, JavaScript.
- Backend: Python, FastAPI, SQLAlchemy, Alembic.
- Database: MySQL 8, UTF-8 (`utf8mb4`), mặc định tại `127.0.0.1:3306`.
- API docs: `http://127.0.0.1:8001/docs`.

```text
backend/
├── alembic/versions/   # Lịch sử schema database
├── app/
│   ├── core/           # Cấu hình và bảo mật
│   ├── crud/           # Truy vấn dữ liệu
│   ├── db/             # Kết nối, bootstrap và seed
│   ├── models/         # Bảng và quan hệ SQLAlchemy
│   ├── routers/        # API endpoints
│   └── schemas/        # Dữ liệu request/response
├── sql/init.sql        # Tạo database rỗng t1shop_ec_db
└── requirements.txt
frontend/
├── index.html
├── pages/
├── css/
├── js/
└── assets/
```

Alembic là cách duy nhất tạo và cập nhật các bảng. `backend/sql/init.sql` chỉ
tạo database rỗng; không chứa bản sao DDL của các bảng.

## Cài và khởi tạo

1. Cài MySQL Server và khởi động dịch vụ MySQL.
2. Chạy `backend/sql/init.sql` bằng MySQL Workbench để tạo database `t1shop_ec_db` (nếu chưa có).
3. Tạo `backend/.env` từ `backend/.env.example`. Điền đúng tên người dùng/mật
   khẩu MySQL trên máy và thay `JWT_SECRET_KEY` bằng một secret riêng.
4. Trong PowerShell, tại thư mục dự án, chạy:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m app.db.bootstrap
uvicorn app.main:app --reload --port 8001
```

`python -m app.db.bootstrap` chạy migration Alembic rồi seed dữ liệu demo. Có
thể chạy lại để nâng cấp schema; seed không ghi đè các bản ghi đã có.

Mở `frontend/index.html` bằng VS Code Live Server. Frontend mặc định gọi API tại
`http://127.0.0.1:8001/api`.

## Phát triển

1. Đăng ký model mới trong `backend/app/models/__init__.py`.
2. Tạo Alembic revision mới khi thay đổi schema; không tạo DDL bảng song song
   trong `init.sql`.
3. Không commit file `.env`, mật khẩu hoặc secret thật.
