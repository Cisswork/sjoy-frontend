# SJoy Admin Panel

The web admin panel for SJoy. It is a Next.js 16 app (App Router, React 19, Tailwind v4) that talks to
`sjoy-backend` at `/v1/admin`. It runs on port **3116**.

The browser never calls the backend directly. Pages load their data on the panel's server, and changes go
through server actions. The admin's token is kept in an httpOnly cookie (`sjoy_admin_session`) that page
scripts cannot read.

## Screens

| Screen | Who sees it |
| --- | --- |
| **Dashboard**: what needs attention, live counts, totals, and 7/30/90-day charts (revenue, coins spent, new users, call minutes; each has a table view) | everyone |
| **Live now**: calls ringing or in progress and live voice rooms, refreshed every 15 seconds | everyone |
| End a call or a room, with a reason | Super Admin, Moderator |
| **Users**: search by name, phone or `usr_` id; detail page with coin ledger, calls, payments, reports and host earnings | everyone |
| Suspend / block / reactivate a user, with a reason | Super Admin, Moderator |
| Add or remove a user's coins (refund or correction), with a reason shown in their ledger | Super Admin, Finance |
| **Reports**: queue of open reports (oldest first), closed and all; detail page with what was said, the call or room, and the person's other reports | everyone |
| Read the reported chat; dismiss, warn (the user sees your message in the app), suspend or block | Super Admin, Moderator |
| **Hosts & KYC**: queue of applications (oldest first), detail page, approve / reject with a reason | everyone views; Super Admin and Moderator decide |
| ID and age-proof documents | Super Admin, Moderator |
| **Payouts**: hosts' requests for their earnings (oldest first); record a payout as paid with the UTR and the rupees sent, or reject it (the coins go back to the host) | Super Admin, Finance and Support view; Super Admin and Finance settle |
| The host's UPI / bank details on a payout (each view is in the audit log) | Super Admin, Finance |
| **Payments**: every coin and VIP order, with filters and the total received | Super Admin, Finance, Support |
| **Prices & settings**: call prices, host share, VIP, paid room fee, coin packages and gifts | Super Admin edits; Finance can see them |
| **Admins**: add admins (a password is shown once), change name or role, reset a password, disable / enable | Super Admin |
| **Audit log**: every admin action, with filters | Super Admin |
| **My account**: change password | everyone |

Roles are set on the backend (`src/services/admin/permissions.js`). The panel hides what a role cannot use,
and the backend refuses it anyway.

## Run locally

```bash
npm install
cp .env.example .env        # SJOY_API_URL = where sjoy-backend runs
npm run dev                 # http://localhost:3116
```

The backend needs the admin tables (`npm run db:migrate` in sjoy-backend) and at least one admin:

```bash
# in sjoy-backend
npm run admin -- create --email you@example.com --name "Your Name"
```

It prints a password once. Sign in with it, then change it under *My account*. Add the other admins from the
*Admins* page.

Other scripts: `npm run build`, `npm start` (the production server), and `npm run typecheck`.

## Deploy (CloudPanel, same server as the backend)

1. **Update the backend first.** In sjoy-backend run `git pull && npm ci --omit=dev && npm run db:migrate`.
   Make sure its `.env` has `TRUST_PROXY=1`, then restart it with pm2. Create the first admin with the command above.
2. **Add a Node.js site** in CloudPanel (e.g. `sjoyadmin.cyberimpulses.com`) with app port **3116**, and turn on
   Let's Encrypt. The panel must be served over **https**: in production the login cookie is `Secure`, and
   browsers do not keep it on plain http.
3. **Clone this folder** into the site and create `.env`:
   ```bash
   SJOY_API_URL=http://127.0.0.1:3115
   ```
   Use the local port, not the public backend URL. The panel then sends each admin's real IP to the backend
   for rate limits and the audit log.
4. **Build and start:**
   ```bash
   npm ci
   npm run build
   pm2 start npm --name sjoy-admin -- start
   pm2 save
   ```
   After each `git pull`, run `npm ci && rm -rf .next && npm run build && pm2 restart sjoy-admin`. When a
   release needs new backend endpoints, update and migrate the backend first.

   Do not add `--omit=dev` here, unlike the backend: the build needs Tailwind and TypeScript, which are dev
   packages. If a build ever fails with `Cannot find module`, install again with `npm ci --include=dev`, then delete
   the old build with `rm -rf .next` before you build. A failed build leaves its error in the `.next` cache.

## Notes

- **Sessions:** a session ends after 12 hours, or after 2 hours unused. When it ends the panel goes back to
  the login page, and after login it returns to the page you were on. After 5 wrong passwords the account is
  locked for 15 minutes. A Super Admin can reset a password on the *Admins* page (which also unlocks the
  account), or on the server with `npm run admin -- reset-password --email ...`.
- **Payouts** are paid outside the app (bank or UPI). Send the money first, then mark the payout as paid with
  the transfer reference. The host gets a notification either way.
- **Price changes** apply to new calls, room entries, gifts and orders; ones already started keep their price.
  Coin packages and gifts are hidden, never deleted, because past orders and gifts point to them.
- **KYC documents** are never public links. The panel fetches them from the backend with the admin's own
  session (`/files/kyc/...`), and each opening is written to the audit log.
- **Dates** are shown in IST, and dashboard days run from midnight to midnight IST.
- The panel sends `noindex` and `X-Frame-Options: DENY` on every page.
