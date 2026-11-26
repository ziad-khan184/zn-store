# Deploy ZN STORE (Render + MongoDB Atlas)

## 1. MongoDB Atlas (database)
1. Sign up at https://www.mongodb.com/cloud/atlas and create a **free cluster**.
2. **Database Access** -> Add user (username + strong password). Avoid special characters like @ : / in the password, or URL-encode them.
3. **Network Access** -> Add IP Address -> **0.0.0.0/0** (Render's IPs change).
4. **Connect -> Drivers** -> copy the connection string and add the database name `znstore` before the `?`:
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/znstore?retryWrites=true&w=majority`

## 2. GitHub
```bash
cd zn-store
git init
git add .
git commit -m "ZN STORE"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/zn-store.git
git push -u origin main
```
`.env` is in `.gitignore`, so your secrets are NOT uploaded.

## 3. Render (website hosting)
**Option A - Blueprint (uses render.yaml):** Render dashboard -> New -> Blueprint -> pick the repo.
Fill in `MONGODB_URI` and `ADMIN_EMAIL` when asked. `JWT_SECRET` is generated for you.

**Option B - manual:** New -> Web Service -> pick the repo, then:
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variables: `MONGODB_URI`, `JWT_SECRET` (long random string), `ADMIN_EMAIL`, `JWT_EXPIRES=7d`
- Health check path: `/api/health`
(Do not set PORT - Render provides it.)

## 4. After deploy
1. Open `https://zn-store-xxxx.onrender.com` - products are seeded automatically on first start.
2. Check `https://.../api/health` shows `{"ok":true,"db":true}`.
3. Sign up with your ADMIN_EMAIL -> menu -> Admin Dashboard.

## Password reset emails
Set these in Render -> Environment:
- `APP_URL` = your site URL, e.g. `https://zn-store-xxxx.onrender.com`
- Gmail example: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=you@gmail.com`,
  `SMTP_PASS=` a 16-character **App Password** (Google Account -> Security -> 2-Step Verification -> App passwords).
  Your normal Gmail password will NOT work.
- `MAIL_FROM=ZN STORE <you@gmail.com>`
Other providers (Brevo, SendGrid, Mailgun, Resend) work too - use their SMTP host, port, user and password.
Without SMTP settings, reset links are only printed in the Render logs.

## Stripe payments
1. Create an account at https://stripe.com and stay in **Test mode** first.
2. Developers -> API keys -> copy the **Secret key** (`sk_test_...`) -> set `STRIPE_SECRET_KEY` in Render.
3. Developers -> Webhooks -> **Add endpoint**:
   - URL: `https://YOUR-SITE.onrender.com/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `checkout.session.expired`
   - Copy the **Signing secret** (`whsec_...`) -> set `STRIPE_WEBHOOK_SECRET` in Render.
4. Make sure `APP_URL` is set to your site URL.
5. Test with card `4242 4242 4242 4242`, any future date, any CVC.
6. When ready to go live: switch Stripe to Live mode, and repeat steps 2-3 with the live keys.

Local testing: install the Stripe CLI and run
`stripe listen --forward-to localhost:3000/api/webhooks/stripe` (it prints a whsec_ secret for .env).

## Image uploads (Cloudinary)
1. Sign up free at https://cloudinary.com.
2. Console -> Dashboard (or Settings -> API Keys): copy **Cloud name**, **API Key**, **API Secret**.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in Render (and `.env` locally).
4. Admin -> Products -> Add/Edit now shows drag & drop upload boxes. Photos are stored in the `zn-store/products` folder.

## Notes
- Free Render services sleep after inactivity; the first visit afterwards can take ~30-60 seconds.
- Every `git push` to main redeploys automatically.
- Custom domain: Render -> your service -> Settings -> Custom Domains, then add the DNS records it shows at your domain provider.

## Troubleshooting
| Problem | Fix |
|---|---|
| Logs: "MongoDB ... querySrv / timed out" | Atlas Network Access must include 0.0.0.0/0 |
| Logs: "bad auth" | Wrong DB user/password in MONGODB_URI (URL-encode special characters) |
| Logs: "JWT_SECRET is missing or too short" | Set JWT_SECRET (16+ characters) |
| Products not showing | Open /api/health; if db is false, fix MONGODB_URI |
