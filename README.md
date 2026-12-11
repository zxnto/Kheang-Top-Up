# Kheang Top Up store

A website where customers buy ROS LD diamonds:

1. Customer enters their **Player ID** and the site shows their in-game name (ROS LD `GET /players/{id}`).
2. They pick a pack and get an **ABA KHQR** code from your ABA payment link.
   Without a seller key they pay the ROS LD store price; sellers with a key get their discount.
3. When ABA approves the payment, the site sends the diamonds (ROS LD `POST /topups`),
   and they arrive in the player's in-game Mail.

Your API keys stay on the server. Customers never see them.

```
src/server.js     web server + API routes + admin
src/orders.js     order life cycle, payment checks, delivery queue, background worker
src/payway.js     ABA PayWay client (KHQR + check transaction)
src/rosld.js      ROS LD partner API client
public/           the store page (English + Khmer)
admin/            /admin page (password protected)
config/packs.json your selling prices
mock/             fake ROS LD + PayWay for testing (no real money)
```

Needs **Node.js 22.13 or newer** (uses the built-in SQLite). Orders are saved in `data/store.db`.

## Try it with fake APIs (no real money)

Run each command in its own terminal:

```powershell
npm install
npm run mock
npm run dev
```

- Store: http://localhost:3000. Test Player IDs: 100001, 100002, 100003, 123456, 777777
- "Pay" a test QR: http://localhost:4010/mock
- Admin: http://localhost:3000/admin (password `admin`)

## Go live (host it online)

You need:
- A **VPS** running **Ubuntu 24.04**, e.g. DigitalOcean, Vultr, Hetzner or AWS Lightsail
  with at least **2 GB of memory** (the hidden Chrome for ABA KHQR needs it; about $10–12/month;
  choose the Singapore region). You get an IP address and a root login.
- A **domain**, e.g. `shop.example.com`. In its DNS settings add an **A record** pointing to the VPS IP.
- Your **ROS LD API key** (dashboard → API keys → Create key; shown only once) and your
  **ABA PayWay merchant ID + API key**.

The `deploy\` folder does the rest from your Windows PC. Run these in PowerShell in this folder.

**1. Upload and install.** The first time it installs Node.js, Caddy (automatic HTTPS), a firewall
and a daily backup. It takes a few minutes.

```powershell
powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1 -Server root@YOUR_SERVER_IP -Domain shop.example.com
```

**2. Add your keys on the server.** The installer tells you which settings are still empty:

```powershell
ssh root@YOUR_SERVER_IP
```
```bash
nano /opt/topup/.env          # fill in keys + a strong ADMIN_PASSWORD, save with Ctrl+O, Enter, Ctrl+X
systemctl restart topup
```

Start with `PAYWAY_BASE=https://checkout-sandbox.payway.com.kh` and test a real sandbox payment.
When it works, change it to `https://checkout.payway.com.kh` and restart.

**3. Finish setup**
- ROS LD dashboard: put your server IP in the **IP allow-list**.
- Give ABA your domain (and server IP) if PayWay asks for them. PayWay sends its payment callback to
  `https://YOUR_DOMAIN/api/payway/callback`.
- Check what you owe ROS LD in their dashboard and pay it there with KHQR regularly.

**Update the site later** (after changing code or `config/packs.json`). Your keys and orders on
the server are kept:

```powershell
powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1 -Server root@YOUR_SERVER_IP
```

**Download the latest backup** of your orders (one is made on the server every night and kept for 14 days):

```powershell
powershell -ExecutionPolicy Bypass -File deploy\download-backup.ps1 -Server root@YOUR_SERVER_IP
```

**Useful commands on the server**

```bash
systemctl status topup        # is it running?
journalctl -u topup -f        # live logs (Ctrl+C to quit)
systemctl restart topup       # restart after editing .env
```

| File | What it is |
|---|---|
| `deploy/deploy.ps1` | Packs the project (without `node_modules`, `.env`, `data`), uploads it, runs `install.sh` |
| `deploy/install.sh` | Server setup/update: Node.js 24, Caddy, `topup` user, service, firewall, backups |
| `deploy/topup.service` | Keeps the store running and restarts it after crashes and reboots |
| `deploy/Caddyfile` | HTTPS for your domain, forwards to the store on port 3000 |
| `deploy/backup.sh` | Daily database backup (`/etc/cron.daily/topup-backup`) |
| `deploy/download-backup.ps1` | Copies the newest backup to your PC |

The firewall allows SSH on port 22. If your server uses another SSH port, change `deploy/install.sh` first.

### Or host it on Render (no server to manage)

`render.yaml` + `Dockerfile` set everything up: Node 24, the hidden Chromium for ABA KHQR, HTTPS, and a
1 GB **persistent disk** at `/var/data` for the database and seller-key secret (Render backs it up daily).
Vercel and other "serverless" hosts can't run this store: no disk, no Chrome, and the store must keep
running while it waits up to 10 minutes for each ABA payment.

1. Render dashboard → **New → Blueprint** → pick this GitHub repo → **Apply**.
2. Type the secret values Render asks for: `PUBLIC_URL` (e.g. `https://kheang-top-up.onrender.com`,
   no slash at the end), `ADMIN_PASSWORD`, `ROSLD_API_KEY`, `ABA_PAY_LINK`. (`HELP_URL` is optional: the store shows https://t.me/kheangggg for support unless you set another link, or `off`.)
3. ROS LD dashboard: add Render's **outbound IP addresses** (Render → your service → **Connect** →
   Outbound) to the **IP allow-list**.
4. Your own domain (optional): Render → your service → **Settings → Custom Domains**, then set
   `PUBLIC_URL` to it.

Plan: **Starter** (512 MB) runs 2 QR codes at once (`ABA_MAX_QR=2`). If the logs show the store
restarting for lack of memory, or you get busy, move to **Standard** (2 GB) and raise `ABA_MAX_QR` to 4.
Only one copy may run, because the database is a file on the disk. Every push to `main` deploys again;
the disk and its orders are kept.

## Sellers (resellers with a key)

**Anyone can buy; a seller key gives a discount.** Step 1 on the home page is "Seller key (optional)".
- **No key:** the customer pays the **ROS LD store price** (no discount) with ABA KHQR.
  One open QR per visitor at a time, and one Chrome tab is always kept free for sellers.
- **With a key:** after **Unlock** the page shows the seller's own prices (store price − their discount).
- Every order is paid with **ABA KHQR**. There is no prepaid balance.
- To sell only to sellers again, set `KEY_REQUIRED=1` in `.env` and restart.
- To charge customers without a key something other than the store price, set it per pack in
  `config/packs.json` (e.g. `"d10000": { "price_cents": 99 }`) and restart.

1. Set `ADMIN_PASSWORD` and `ABA_PAY_LINK` in `.env` and restart (the admin page is off without a password;
   sellers can't pay without the link).
2. Open `/admin` → **Sellers** → enter a name and a discount → **Create seller**.
   Copy the key (`ks_...`) and send it to the seller privately.
3. The seller opens `https://YOUR_DOMAIN`, enters the key, a Player ID and a pack, and taps
   **Pay with ABA KHQR**.

### Paying with ABA KHQR (your ABA payment link)

1. The server opens your ABA payment link (`ABA_PAY_LINK` in `.env`) in a hidden Chrome, types the
   order's exact amount, presses Continue and shows the seller ABA's own KHQR picture with a countdown.
2. The seller pays it in ABA Mobile or any banking app that takes KHQR.
3. ABA's page reports "approved", the order becomes `paid` and the diamonds are sent automatically.

- Each open QR is one hidden Chrome tab. At most `ABA_MAX_QR` (default 4) at once, 2 per seller.
- Admin shows these orders as **ABA KHQR**. If you can see a payment in your ABA app but the site missed it
  (for example it restarted while the QR was open), click **Confirm paid**.
- **Cancel** (on unpaid, expired or failed orders) marks an order `cancelled`: it can no longer be confirmed or sent.
  If a cancelled order was already paid, refund it by hand in the ABA app.
- Every approved payment is written to the log (`journalctl -u topup | grep APPROVED`) with the ABA ref,
  so you can match it against your ABA statement.
- **This is not an official ABA API.** It uses ABA's own payment-link page. If ABA changes that page, QRs stop
  (nobody can buy) until `src/abalink.js` is updated. USD only, no refunds through the site:
  refund by hand in the ABA app.
- Test without money: `npm run mock` + `npm run dev`, pay with ABA KHQR, then click **Scan** and
  **Pay this KHQR** at http://localhost:4010/mock. The first real test: pay a small pack and check it in ABA.

- **Seller price** = ROS LD store price − their discount (0–35%), never below your own cost.
- If the game refuses a top-up after payment, the order becomes `failed` and shows under "Needs attention"
  in /admin: click **Retry send**, or refund the seller by hand in the ABA app.
- **Copy key** copies the seller's key again any time. Keys are saved encrypted; the secret is in
  `data/seller-keys.secret`, which is not in the daily backup. If you move to a new server, copy that file
  too, or use **New key** once per seller. (Keys made before Copy key existed need **New key** once.)
- **New key** replaces a lost or leaked key (the old one stops at once). **Disable** blocks a seller.
- The old `/seller` page now redirects to the store.
- Every seller top-up is real: it is added to what you owe ROS LD, like customer orders.

## How it stays safe

- Prices are set on the server. The browser can't change what a customer pays.
- The PayWay callback is never trusted by itself. It only makes the server ask PayWay
  whether the order is really paid, and checks the amount.
- Every order uses its PayWay `tran_id` as the ROS LD `ref`, so a retry can never send diamonds twice.
- If ROS LD is down or times out after a payment, the order stays `paid` and is retried every 15 s
  (after first checking `GET /topups/{ref}`). If ROS LD refuses for good (e.g. the player no longer exists)
  the order becomes `failed` and shows up under "Needs attention" in /admin for a manual retry or refund.
- Unpaid QR codes expire after `PAYWAY_QR_LIFETIME_MIN` minutes.
- Basic rate limits per visitor protect your ROS LD key limit (120 calls/min).
