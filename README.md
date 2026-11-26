# ZN STORE — Full Stack Clothing Website

**Stack:** HTML5 · CSS3 · JavaScript (script.js) · React 18 + Vite · Node.js · Express · MongoDB (Mongoose) · JWT auth (bcrypt)

## Run
1. Install **Node.js 18+** and either **MongoDB Community** (local) or create a free **MongoDB Atlas** cluster.
2. Set up:
```bash
cd zn-store
npm install
cp .env.example .env      # Windows: copy .env.example .env
# edit .env -> set MONGODB_URI and a long random JWT_SECRET
npm start
```
3. Open http://localhost:3000 — products are seeded automatically on first start
   (re-seed any time with `npm run seed`).

**Become admin:** set `ADMIN_EMAIL=your@email.com` in `.env`, then sign up with that email (or restart the server if the account already exists). Open the 👤 menu → **⚙ Admin Dashboard**.

## Structure
```
zn-store/
├── server.js            # Express app, routes, error handler
├── seed.js              # seeds products into MongoDB
├── .env.example         # MONGODB_URI, JWT_SECRET, PORT
├── config/db.js         # Mongoose connection
├── models/              # User, Product, Order, Subscriber, Message
├── middleware/auth.js   # JWT protect / optionalAuth / adminOnly
├── utils/mailer.js      # sends emails (SMTP) or prints them in dev
├── routes/              # auth, products, reviews, orders, admin, misc (newsletter/contact)
├── data/products.json   # seed data
└── client/            # React frontend (Vite) - see 'Frontend with Vite' below
```

Deploying online: see **DEPLOY.md** (Render + MongoDB Atlas).

## API
| Method | Route | Purpose |
|---|---|---|
| GET | /api/products?category=&search=&sort=&minPrice=&maxPrice=&sizes=&inStock=&onSale= | List / filter / sort products |
| GET | /api/products/suggest?q= | Search suggestions |
| GET | /api/products/facets | Price range + sizes for filters |
| GET | /api/products/:id | Single product |
| POST | /api/auth/register | Create account → returns JWT |
| POST | /api/auth/login | Log in → returns JWT (rate-limited) |
| POST | /api/auth/forgot | Email a password reset link |
| GET | /api/auth/reset/:token | Check a reset link is valid |
| POST | /api/auth/reset/:token | Set new password (logs in) |
| GET | /api/auth/me | Current user (Bearer token) |
| PUT | /api/auth/wishlist | Save wishlist to account |
| POST | /api/orders | Place order (guest or logged in; prices & stock from DB) |
| GET | /api/orders/confirm?session_id= | Confirm Stripe payment after redirect |
| POST | /api/webhooks/stripe | Stripe webhook (marks orders paid / expired) |
| GET | /api/config | Tells the site whether payments are enabled |
| GET | /api/orders/my | Logged-in user's order history |
| GET | /api/products/:id/reviews | Reviews + star breakdown |
| POST | /api/products/:id/reviews | Add / update your review (logged in) |
| DELETE | /api/products/:id/reviews/:reviewId | Delete review (owner or admin) |
| GET | /api/admin/upload-signature | Signed Cloudinary upload (admin) |
| GET | /api/admin/sales?days=&tz= | Sales analytics (admin) |
| GET | /api/admin/stats | Dashboard stats (admin) |
| GET/POST | /api/admin/products | List / create products (admin) |
| PUT/DELETE | /api/admin/products/:id | Edit / delete product (admin) |
| GET | /api/admin/orders?status=&search= | All orders (admin) |
| PATCH | /api/admin/orders/:id | Change order status (admin; cancelling restocks) |
| GET | /api/admin/users | All customers (admin) |
| PATCH | /api/admin/users/:id/role | Make / remove admin (admin) |
| GET | /api/admin/messages, /api/admin/subscribers | Inbox (admin) |
| POST | /api/newsletter | Newsletter signup |
| POST | /api/contact | Contact form |

## Features
Hero with animated background, marquee, collections, live search/filter/sort, product quick-view
with size picker, cart drawer + checkout, wishlist, dark/light mode, sale countdown, testimonials,
newsletter, contact form, toasts, scroll animations, back-to-top, fully responsive, cart saved in localStorage.

Login system: register/login modal, passwords hashed with bcrypt, JWT sessions (7 days), My Account drawer with order history, wishlist synced to account, checkout auto-filled when signed in.

Admin dashboard: overview stats (revenue, orders, customers, low stock, orders-by-status chart), add/edit/delete products with image preview, search/filter orders and change status (cancelling restocks items), customer list with admin role management, contact inbox and newsletter subscribers.

Reviews: logged-in customers can rate (1-5 stars) and review products, one review each (editable). Purchases are marked 'Verified buyer'. Average rating and count update automatically; admins can delete any review.

Password reset: 'Forgot password?' on the login screen emails a secure one-time link (valid 30 minutes). Without SMTP configured, the link is printed in the server terminal for local testing. Resetting logs out old sessions on other devices.

Stripe payments: checkout redirects to Stripe's hosted payment page (cards, Apple Pay, Google Pay). Orders are marked paid via webhook and on return; stock is only taken once paid; unpaid sessions expire after 1 hour. Without Stripe keys, orders are taken as pay-on-delivery. Test card: 4242 4242 4242 4242.

Product gallery: each product has a cover photo plus up to 8 extra photos (added in Admin -> Products). The product pop-up shows a gallery with arrows, thumbnails, swipe on mobile, keyboard arrows and click-to-zoom; product cards show the 2nd photo on hover.

Image uploads: with Cloudinary configured, admins drag & drop photos (cover + up to 8 gallery photos) with progress bars; images upload straight from the browser to Cloudinary using a short-lived signature from the server (the API secret never reaches the browser) and are served auto-optimised (format, quality, 1200px). Gallery photos can be reordered and removed. Pasting URLs still works.

Order emails: customers get a confirmation email with items and totals when they order (pay on delivery) or when Stripe payment succeeds (sent once only), plus emails when an admin marks the order shipped, delivered or cancelled (can be switched off per change in Admin -> Orders). The ADMIN_EMAIL gets a 'New order' alert. Uses the same SMTP settings as password reset; without SMTP, emails print in the server terminal.

Wishlist page: the ♡ in the menu opens a wishlist with photos, prices, stock warnings, size picker, Move to Bag / Move All, remove, clear and a Share link (?wishlist=1,2,3) that others can save to their own wishlist. The product pop-up also has a ♡ button. Saved per account when logged in, in the browser for guests.

Sales charts: Admin -> Sales shows revenue/orders over 7 days, 30 days, 90 days or 12 months (interactive SVG line chart with hover tooltips), totals with % change vs the previous period, average order value, top 5 products, revenue by category donut, and CSV export. Uses the admin's local timezone for daily grouping. No chart library needed.

Search & filters: live search suggestions (matching products with photos and prices, highlighted text, categories, recent searches, full keyboard support) and a Filters panel with a two-handle price slider, size buttons, In stock and On sale toggles. Active filters show as removable chips with a result count; new 'Newest' sort.

## Code review fixes (v2.4)
- No overselling: stock is reserved atomically; if two customers buy the last item, the second gets a clear "just sold out" message.
- Admin manually marking an unpaid Stripe order as paid/shipped now deducts stock.
- Overview revenue no longer counts unpaid Stripe orders (matches the Sales tab).
- Deleting a product also deletes its reviews.
- Shared rate limiter with automatic cleanup (login, register, password reset, contact, newsletter, orders).
- Removed the 1-second delay after password reset.
- Security headers (nosniff, frame-deny, referrer policy), hidden X-Powered-By, "trust proxy" set before routes.
- Sold-out products show a "Sold out" tag and can't be added to the bag; quantity can't exceed stock.

## Frontend with Vite (v3)
The React app now lives in `client/` and is built by Vite (no more in-browser Babel), so pages load much faster.
```
client/
├── index.html
└── src/
    ├── main.jsx     # entry: style.css -> script.js -> App.jsx
    ├── App.jsx      # all React components
    ├── script.js    # helpers (theme, API, uploads...)
    └── style.css
vite.config.js       # builds to dist/, proxies /api to :3000 in dev
```
**Development** (two terminals, live reload):
```bash
npm run dev          # API server on http://localhost:3000
npm run dev:client   # site on http://localhost:5173  <- open this
```
**Production / local preview:**
```bash
npm run build        # creates dist/
npm start            # serves dist/ + API on http://localhost:3000
```
Render runs `npm install && npm run build` automatically (see render.yaml).
