# FoodHub (Django backend + React front end)

Local-only site. Django serves the API **and** the React files from one origin,
using session cookies + CSRF protection.

## Setup

```bash
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt   # use requirements-mysql.txt if you will use MySQL

cp .env.example .env              # never commit .env
```

Then choose a database (see below), and run:

```bash
python manage.py makemigrations menu orders
python manage.py migrate
python manage.py createsuperuser  # <- this is the ONE admin account
python manage.py seed_foods       # optional: 5 sample foods
python manage.py test             # run all tests
python manage.py runserver
```

Open http://127.0.0.1:8000/ . The admin signs in on the normal Login page
(username or email + password) and lands on the Dashboard.

## Choosing the database

You pick it with one line in `.env`. Restart the server after changing it.

### Option A: SQLite (default, easiest)
```
DB_ENGINE=sqlite
```
Nothing to install. Data is stored in the file `db.sqlite3`.

### Option B: MySQL
1. Install MySQL 8.0.11+ (or MariaDB 10.5+) and create the database and a user:
   ```sql
   CREATE DATABASE foodhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'foodhub_user'@'localhost' IDENTIFIED BY 'your-password';
   GRANT ALL PRIVILEGES ON foodhub.* TO 'foodhub_user'@'localhost';
   GRANT ALL PRIVILEGES ON test_foodhub.* TO 'foodhub_user'@'localhost';  -- lets `manage.py test` create its test DB
   ```
2. `pip install -r requirements-mysql.txt` (mysqlclient may need MySQL client headers on Linux/macOS).
3. In `.env` set:
   ```
   DB_ENGINE=mysql
   DB_NAME=foodhub
   DB_USER=foodhub_user
   DB_PASSWORD=your-password
   DB_HOST=127.0.0.1
   DB_PORT=3306
   ```
4. Run `python manage.py migrate` and `python manage.py createsuperuser`.

### Switching later
The two databases are separate and data does not move automatically. After switching,
run `migrate` and `createsuperuser` again and re-add your foods. The food images stay in
the `media/foods/` folder either way. To move existing data, run
`python manage.py dumpdata --natural-foreign --natural-primary -e contenttypes -e auth.permission > data.json`
on the old database, switch `DB_ENGINE`, run `migrate`, then `python manage.py loaddata data.json`.

## Roles
- **admin**: the superuser you create. Manages foods (with image upload), users
  (suspend/activate), orders (status flow) and sees stats. Cannot be created via signup.
- **user**: anyone who signs up. Browses the menu, uses the cart, places and cancels orders.

## Security notes
- Passwords hashed (PBKDF2) + Django password validators (min 8, not common, not numeric-only).
- Login: generic error for wrong user/password, lockout after 5 failures
  (per IP + account) or 20 per IP for 15 minutes, sign-up rate limit, session id
  rotated on login, suspended users blocked and logged out immediately.
- CSRF token required on every POST/PUT/DELETE; session + CSRF cookies are HttpOnly, SameSite=Lax.
- Role checks happen on the server for every admin/user endpoint.
- Image uploads: verified with Pillow, JPEG/PNG/WebP only, max 2 MB, random file names.
- Prices and totals are always calculated on the server.
- `DEBUG=1` is for local use only. Set `DJANGO_DEBUG=0` and `DJANGO_SECRET_KEY` before any deployment.

## API summary
Auth: `GET /api/auth/me/`, `POST /api/auth/signup|login|logout/`
Public: `GET /api/foods/`
User: `GET|POST /api/cart/`, `PUT|DELETE /api/cart/items/<food_id>/`, `GET|POST /api/orders/`, `POST /api/orders/<id>/cancel/`
Admin: `GET|POST /api/admin/foods/`, `GET|POST|DELETE /api/admin/foods/<id>/`, `GET /api/admin/users/`,
`POST /api/admin/users/<id>/suspend|activate/`, `GET /api/admin/orders/`, `POST /api/admin/orders/<id>/status/`, `GET /api/admin/stats/`

## Continuous integration (GitHub Actions)
`.github/workflows/ci.yml` runs on every push and pull request:
1. **SQLite tests** on Python 3.11 and 3.12 (plus `manage.py check` and a check that migrations are committed).
2. **MySQL 8 tests** against a real MySQL service container.
3. **Front-end syntax check** of `app.js`.

The "migrations are up to date" step fails until you run `python manage.py makemigrations menu orders`
and commit the generated `migrations/` folders. CI uses throwaway credentials, so no GitHub secrets are needed.
