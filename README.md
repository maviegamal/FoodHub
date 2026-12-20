# FoodHub

Food ordering website. Django back end (JSON API) + React front end, served from one origin.
Local use only (code review), not production.

## Project layout

```
manage.py
config/          settings, urls
core/            API helpers, serves the front end
accounts/        signup, login, logout, admin user management
menu/            foods, image upload, seed_foods command
orders/          cart, orders, admin order management and stats
frontend/        index.html, app.js, style.css
requirements/    requirements.txt, requirements-mysql.txt
```

## Setup

```bash
python -m venv venv
venv\Scripts\activate              # Linux/macOS: source venv/bin/activate
pip install -r requirements/requirements.txt
```

## Run

Migration files are not committed. Generate them before `migrate`:

```bash
python manage.py makemigrations accounts menu orders
python manage.py migrate
python manage.py createsuperuser   # this account is the admin
python manage.py seed_foods        # optional: sample foods
python manage.py runserver
```

Open http://127.0.0.1:8000/ and sign in with the admin account on the normal login page.

## Tests

```bash
python manage.py test
```

## Database

SQLite is the default and needs no setup (file `db.sqlite3`).

To use MySQL, create the database and user:

```sql
CREATE DATABASE foodhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'foodhub_user'@'localhost' IDENTIFIED BY 'your-password';
GRANT ALL PRIVILEGES ON foodhub.* TO 'foodhub_user'@'localhost';
GRANT ALL PRIVILEGES ON test_foodhub.* TO 'foodhub_user'@'localhost';
```

Install the MySQL requirements:

```bash
pip install -r requirements/requirements-mysql.txt
```

Create a file named `.env` in the project root (it is git-ignored):

```
DB_ENGINE=mysql
DB_NAME=foodhub
DB_USER=foodhub_user
DB_PASSWORD=your-password
DB_HOST=127.0.0.1
DB_PORT=3306
```

Then run `makemigrations`, `migrate` and `createsuperuser` as above.
SQLite and MySQL data are separate and do not move between each other.

## CI

`.github/workflows/ci.yml` runs on push to main, pull requests and manual runs:

1. SQLite tests on Python 3.11 and 3.12, with `manage.py check --fail-level WARNING`
2. MySQL 8 tests
3. Compile check of `frontend/app.js`

Both test jobs run `makemigrations accounts menu orders` before `migrate`.
