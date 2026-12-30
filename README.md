# MANOR — Clothing Store + Admin Dashboard

Full-stack e-commerce site: **Django REST API** (`backend/`) + **React 19 / Vite / Tailwind v4** (`frontend/`).

## Run locally

**1. Backend** (MySQL must be running, database `manorecom_db`)

```bash
cd backend
env\Scripts\activate          # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # this account can open /dashboard
python manage.py runserver
```

**2. Frontend**

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

The frontend reads the API address from `frontend/.env` → `VITE_API_backend_URL=http://127.0.0.1:8000/api`.

## What's inside

### Storefront
- Home: hero carousel and inline YouTube video (managed from the dashboard), category showcase, new arrivals, flash sale with countdown, best sellers, newsletter
- Shop / category pages with filters (sub-category, size, price, stock, sale), sorting, search and "load more"
- Live search overlay, mega menu, mobile menu, slide-out cart drawer with free-delivery progress
- Product page: image gallery with zoom, size and colour selection, stock status, size guide, reviews and ratings, related products
- Cart, checkout (guest or signed-in, delivery zones, coupon codes, payment methods), order confirmation, order tracking
- Accounts: sign in with phone, email or username (or Google), register, order history and cancellation, profile, password change, wishlist
- Help/policies, about, contact form, 404 page

### Admin dashboard (`/dashboard`, staff accounts only)
- Overview: revenue, orders, average order value and new-customer KPIs with change vs. the previous period; revenue/orders chart (7/30/90 days, chart or table view); orders by status; recent orders; top products; low-stock alerts
- Orders: status tabs, search, detail panel, status and payment updates (cancelling restocks automatically), printable invoice, CSV export
- Products: create/edit with main image and gallery, sizes, colours, sale price, stock, visibility and homepage flags
- Staff & roles (owner only): create roles with see/add/edit/delete permissions per area, give them to accounts, change or remove access at any time
- Home page sections: reorder, hide or rename every section, set how many products New arrivals / Best sellers / Flash sale show or hand-pick them, and add your own product sections (e.g. Winter collection)
- Categories and sub-categories, homepage banners, coupons, review moderation, contact messages, customers (activate/deactivate, staff access), payment methods, newsletter subscribers

### Backend highlights
- Checkout recalculates every price on the server, checks and decrements stock inside a transaction, and validates coupons, so customers can't change prices from the browser
- Permissions: anyone can read the catalogue; staff can only do what their role allows (`backend/accounts/roles.py`), superusers are owners with full access; customers see only their own orders
- JWT auth with refresh tokens; `/api/docs/` serves Swagger API docs
- Run the tests with `python manage.py test ecomapp`

## Configuration (`backend/.env`)

| Variable | Default |
|---|---|
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | `manorecom_db`, `root`, *(empty)*, `localhost`, `3306` |
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS` | dev key, `1`, `127.0.0.1,localhost` |
| `DELIVERY_CHARGE_INSIDE`, `DELIVERY_CHARGE_OUTSIDE`, `FREE_SHIPPING_THRESHOLD` | `60`, `120`, `3000` |
| `LOW_STOCK_THRESHOLD` | `5` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `FRONTEND_URL` | Google sign-in settings |

Before going live, set a new `DJANGO_SECRET_KEY`, set `DJANGO_DEBUG=0`, and rotate the Google client secret (it used to be hard-coded in `settings.py`).

The previous frontend components are kept in `frontend/_legacy_src/` for reference and can be deleted.
