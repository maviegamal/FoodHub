# FoodHub

A food ordering website. Users browse the menu, fill a cart and place orders (cash on delivery). One admin account manages the menu, users and orders. The Django back end exposes a JSON API and also serves the React front end, so everything runs from one address.

## Technology

| Part | Technology |
|---|---|
| Back end | Python 3.11 or 3.12, Django 5 (plain JSON views, no Django REST Framework) |
| Database | SQLite |
| Front end | React 18 with Babel and Bootstrap, loaded from CDNs (internet access is needed to view the site) |
| Images | Pillow for validation, files stored in `media/` |
| Static files | WhiteNoise (used when `DJANGO_DEBUG` is not `1`) |
| Tests and CI | Django test runner, GitHub Actions |

## Features

**Visitors**
- Browse the available foods.
- Sign up and log in with a username or an email address.

**Users**
- Add foods to a cart, change quantities (1 to 20) and remove items.
- Check out with address, phone number and an optional note.
- View their own orders and cancel an order while it is still pending.

**Admin** (the Django superuser, created with `createsuperuser`; there is only the admin and normal users for now)
- Add, edit and delete foods, including the image and availability.
- List users, suspend and re-activate them.
- List all orders and move them through the order statuses.
- View site statistics.

Order statuses: `pending`, `preparing`, `out_for_delivery`, `delivered`, and `cancelled` (allowed from the first three). Order totals are always calculated on the server from database prices.

## Security features

**Authentication and sessions**
- Django sessions, HttpOnly cookies, `SameSite=Lax`, 7 day lifetime.
- Passwords are stored as PBKDF2 hashes and checked with Django's validators (minimum 8 characters, not common, not only digits, not similar to the user data, maximum 128).
- Login errors are identical for an unknown user and a wrong password. A suspended user sees the "suspended" message only after entering the correct password.
- Suspending a user ends their existing sessions. The admin account cannot be suspended.

**Brute force protection**
- Login lockout: 5 failures per IP and account, or 20 per IP, block for 15 minutes (HTTP 429).
- Signup limit: 10 per IP per hour.
- Counters are kept in memory, so they reset when the server restarts.

**CSRF**
- The CSRF cookie is HttpOnly. The front end gets a token from `GET /api/auth/me/` and sends it in the `X-CSRFToken` header on every non-GET request. Login, signup and logout return a fresh token.

**Access control**
- Every API view declares who may call it: `public`, `login`, `user` or `admin`. Role checks happen on the server, not only in the interface.
- Normal users cannot call admin endpoints (403) and the admin cannot use the user cart (403).
- The admin cannot be created by signup. Extra fields such as `is_superuser` or `role` in a signup request are ignored.
- Usernames such as admin, administrator, root, owner, staff, support and system are reserved.

**Input validation**
- Username: 3 to 30 characters (letters, digits, dot, underscore), unique ignoring case. Email: valid and unique ignoring case.
- Food: name up to 120, cuisine up to 60, description up to 1000, price at least 0.01, rating 0 to 5.
- Order: address 5 to 255, phone 7 to 20, note up to 255.
- Request bodies are limited to 3 MB and errors are returned as JSON with a clear status code.

**Image uploads**
- Only JPEG, PNG and WebP, maximum 2 MB, verified with Pillow (not only by file extension).
- Files are saved with random names. Path traversal in `/media/` requests is blocked.

**Security settings when `DJANGO_DEBUG` is not `1`**
- Secure cookies, redirect to HTTPS and HSTS are switched on.
- Django refuses to start without `DJANGO_SECRET_KEY`.
- Always on: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`.

## API

```
GET  /api/auth/me/                      public   current user and CSRF token
POST /api/auth/signup/                  public
POST /api/auth/login/                   public
POST /api/auth/logout/                  public
GET  /api/foods/                        public   available foods only
GET|POST /api/cart/                     user
PUT|DELETE /api/cart/items/<food_id>/   user
GET|POST /api/orders/                   user     list orders, checkout
POST /api/orders/<id>/cancel/           user
GET|POST /api/admin/foods/              admin
GET|POST|DELETE /api/admin/foods/<id>/  admin    POST on an id updates the food
GET  /api/admin/users/                  admin
POST /api/admin/users/<id>/suspend/     admin
POST /api/admin/users/<id>/activate/    admin
GET  /api/admin/orders/                 admin
POST /api/admin/orders/<id>/status/     admin
GET  /api/admin/stats/                  admin
```

## Project layout

```
manage.py
requirements.txt
config/          settings and urls
core/            API helpers (@api decorator, errors), serves the front end and images
accounts/        signup, login, logout, throttling, admin user management
menu/            foods, image upload, seed_foods command
orders/          cart, orders, admin order management and statistics
frontend/        index.html, app.js, style.css
.github/workflows/ci.yml
```

## Run locally

Create a virtual environment and install the requirements:

```bash
python -m venv venv
venv\Scripts\activate              # Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
```

Migration files are not committed. Generate them before `migrate`:

```bash
python manage.py makemigrations accounts menu orders
python manage.py migrate
python manage.py createsuperuser   # this account is the admin
python manage.py runserver
```

Open http://127.0.0.1:8000/ and sign in with the admin account on the normal login page. Add foods from the admin dashboard.

Optional: `python manage.py seed_foods` adds five sample foods with placeholder images.

The database is the file `db.sqlite3` and uploaded images go to `media/`. Both are created on your computer and are not committed.

## Configuration

Optional. Create a file named `.env` in the project root (it is git-ignored) or set environment variables.

| Variable | Default | Meaning |
|---|---|---|
| `DJANGO_DEBUG` | `1` | `1` for local development. Anything else turns on the production security settings |
| `DJANGO_SECRET_KEY` | built-in development key | Required when `DJANGO_DEBUG` is not `1` |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Allowed host names, comma separated |
| `FOODHUB_DATA_DIR` | project folder | Folder for `db.sqlite3` and `media/` |

Generate a secret key with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

## Tests

```bash
python manage.py test
```

The suite covers signup and login rules, lockout, CSRF, role access, suspension, food management and image validation, cart, checkout and order statuses, and media serving. It runs in about 40 seconds.

## CI

`.github/workflows/ci.yml` runs on push to main or master, pull requests and manual runs:

1. `test-sqlite`, on Python 3.11 and 3.12:
   - `manage.py check --fail-level WARNING`
   - `makemigrations accounts menu orders`, then `migrate`
   - `manage.py test`
   - `collectstatic` with `DJANGO_DEBUG=0`
2. `frontend-syntax`: compiles `frontend/app.js` with esbuild

CI uses throwaway settings only. No secrets are stored in the repository.

##Link TO THE SITE


`link` foodhub-production-9ffe3629.up.railway.app
