# Deploying Uriel Diamonds (Python) to the KVM server

The site is now a Flask app, run by Gunicorn behind nginx, the same way as stockbata.in. It has
its own folder, port, service and virtual environment, so its libraries can never clash with
engagengrow or stockbata.

| | engagengrow.com | stockbata.in | **Uriel** |
|---|---|---|---|
| Folder | (its own) | `/opt/stockbata_app` | **`/opt/uriel_app`** |
| Port (localhost only) | 8000 | 8001 | **8002** |
| systemd service | (its own) | `stockbata` | **`uriel`** |
| Python libraries | (its own) | `/opt/stockbata_app/.venv` | **`/opt/uriel_app/.venv`** |
| nginx site | (its own) | `stockbata.in` | **`uriel`** |
| Data | PostgreSQL | PostgreSQL `stockbata_db` | **`data/` folder (db.json + photos)** |

In this guide, **`urieldiamonds.in` stands for your domain**. Replace it everywhere with the real
one. The server IP is the one in the stockbata guide; use another IP if Uriel goes elsewhere.

**Things to know**
- **No Node.js on the server.** The stylesheet `static/css/site.css` is built on your PC and
  uploaded. Rebuild it only when you change classes in templates or JavaScript (see "Changing the
  look" below).
- **`data/` is uploaded once.** Everything the owner adds (pieces, transformations, photos,
  customer requests, page text) lives in `/opt/uriel_app/data/`. It is in the first upload only.
  Updates leave it out, so they can never overwrite the owner's changes.
- **Runs as its own user** (`uriel`, not root). The app can only write to `data/`.
- **Owner login works only over HTTPS.** The login cookie is marked secure in production, so
  finish Step 5 (certbot) before logging in.
- **Python 3.10 or newer** is needed. stockbata's Pillow version needs the same, so the server
  already has it.

---

## Prerequisites

1. **DNS.** In the domain provider's panel, add two **A records**:
   - `urieldiamonds.in` → `45.80.152.230`
   - `www.urieldiamonds.in` → `45.80.152.230`

   Check from Windows with `nslookup urieldiamonds.in`. HTTPS (Step 5) needs this working.
2. **SSH access**: `ssh root@45.80.152.230` works (same as for stockbata).
3. **Ports 80 and 443 open.** They already are if stockbata works.

---

## Step 1: Package the site (Windows PowerShell)

```powershell
cd c:\Users\xjhapra\uriel_website
tar --exclude=.venv --exclude=__pycache__ --exclude="*.pyc" --exclude=.env `
    --exclude=backups --exclude=logs --exclude=node_modules --exclude="_*.py" `
    -czf ..\uriel_app.tar.gz -C . uriel_app
```

This makes `c:\Users\xjhapra\uriel_app.tar.gz` (about 2 MB).

- It **includes** `uriel_app/data/`, so the current pieces and your edits (such as "Halo Ring")
  go live.
- It **excludes** `.env`, so no local password is shipped. The server makes its own in Step 3.

## Step 2: Upload it

```powershell
scp c:\Users\xjhapra\uriel_app.tar.gz root@45.80.152.230:/tmp/
```

## Step 3: Install on the server

```bash
ssh root@45.80.152.230

mkdir -p /opt
tar -xzf /tmp/uriel_app.tar.gz -C /opt
cd /opt/uriel_app

# Files written on Windows can have Windows line endings, which bash cannot run. Fix them:
sed -i 's/\r$//' deploy/*.sh

# One-time setup: venv, user, .env, service, nginx site, nightly backup
bash deploy/server_setup.sh urieldiamonds.in
```

The script:
1. checks that port 8002 is free;
2. installs python3-venv, nginx and certbot (already present if stockbata runs);
3. creates the `uriel` user;
4. writes `/opt/uriel_app/.env` with a **new owner password** and secret key;
5. creates `/opt/uriel_app/.venv` and installs `requirements.txt`;
6. installs and starts the `uriel` service;
7. adds the nginx site;
8. sets up the nightly backup and takes the first one.

**Write down the owner password it prints.** You can read it again with
`grep ADMIN_PASSWORD /opt/uriel_app/.env`.

Quick check:
```bash
systemctl status uriel                                               # active (running)
curl -s http://127.0.0.1:8002/health                                 # {"status":"ok"}
curl -s -o /dev/null -w "%{http_code}\n" -H "Host: urieldiamonds.in" http://127.0.0.1/   # 200
```

## Step 4: Check in a browser

Once DNS works, `http://urieldiamonds.in` shows the site. The owner login will not work until
Step 5.

## Step 5: HTTPS

```bash
certbot --nginx -d urieldiamonds.in -d www.urieldiamonds.in
```

When asked, choose to **redirect** HTTP to HTTPS. Certbot edits `/etc/nginx/sites-available/uriel`
and renews the certificate automatically. Check renewal with `certbot renew --dry-run`.

## Step 6: First login

1. Open `https://urieldiamonds.in/admin` and log in with the password from Step 3.
2. In **Home & About**, fill in the shop details that are still placeholders: WhatsApp, email,
   Instagram and opening hours.

To change the owner password:
```bash
nano /opt/uriel_app/.env        # edit ADMIN_PASSWORD=...
systemctl restart uriel
```
Use at least 12 characters. Changing `SECRET_KEY` as well logs out everyone who is signed in.

---

## Future updates (redeploy)

**1. On your PC, package without `data/`:**

```powershell
cd c:\Users\xjhapra\uriel_website
tar --exclude=.venv --exclude=__pycache__ --exclude="*.pyc" --exclude=.env `
    --exclude=backups --exclude=logs --exclude=node_modules --exclude="_*.py" `
    --exclude=uriel_app/data `
    -czf ..\uriel_app.tar.gz -C . uriel_app
scp c:\Users\xjhapra\uriel_app.tar.gz root@45.80.152.230:/tmp/
```

> Never use the Step 1 command for updates. It contains your local `data/` and would replace
> everything the owner changed on the live site.

**2. On the server:**

```bash
tar -xzf /tmp/uriel_app.tar.gz -C /opt
cd /opt/uriel_app
sed -i 's/\r$//' deploy/*.sh
bash deploy/redeploy.sh
```

`redeploy.sh`:
1. backs up `data/`;
2. updates the Python libraries;
3. checks the new code loads;
4. fixes file ownership;
5. restarts the service and checks `/health` returns 200.

If the new code doesn't load, it stops before the restart and the running site is untouched.

---

## Backups and restore

`deploy/backup.sh` runs every night at 02:45 (`/etc/cron.d/uriel-backup`) and before every
redeploy.

- It saves `data/` as `backups/uriel_data_<date>.tar.gz`.
- It keeps the newest 14.
- It keeps a backup only if the `db.json` inside it is valid.
- The log is `logs/backup.log`, and `backups/LAST_SUCCESS` holds the time of the last good backup.

Backups on the same server do not survive losing the server. To copy each backup elsewhere, add
`BACKUP_RSYNC_TARGET=backupuser@other-host:/srv/uriel-backups` to `/opt/uriel_app/.env`. It needs
`rsync` and an SSH key. You can also download one to your PC now and then:

```powershell
scp root@45.80.152.230:/opt/uriel_app/backups/uriel_data_YYYYMMDD_HHMMSS.tar.gz c:\Users\xjhapra\
```

**Restore** (this replaces the live content, so stop the site first):
```bash
cd /opt/uriel_app
systemctl stop uriel
mv data data.before-restore
tar -xzf backups/uriel_data_YYYYMMDD_HHMMSS.tar.gz
chown -R uriel:uriel data
systemctl start uriel
# when the site looks right: rm -rf data.before-restore
```

---

## Working on the site on your PC

```powershell
cd c:\Users\xjhapra\uriel_website\uriel_app
py -3.11 -m venv .venv                      # once
.venv\Scripts\pip install -r requirements.txt   # once, and after requirements change
.venv\Scripts\python run_dev.py             # http://127.0.0.1:5000, password "dev-password"
```

It uses `uriel_app/data/`. To use a different password locally, create `uriel_app/.env` from
`.env.example` and set `FLASK_ENV=development`.

**Changing the look.** Styles are Tailwind classes in `templates/` and `static/js/`. After
changing classes, rebuild the stylesheet and include it in the next upload:

```powershell
cd c:\Users\xjhapra\uriel_website\uriel_app
npm install          # once (installs Tailwind on your PC only)
npm run build:css    # writes static/css/site.css
```

---

## Useful commands

| Task | Command |
|---|---|
| Is it running? | `systemctl status uriel` |
| Last 50 log lines | `journalctl -u uriel -n 50 --no-pager` |
| Follow logs live | `journalctl -u uriel -f` |
| Restart | `systemctl restart uriel` |
| Test nginx config | `nginx -t && systemctl reload nginx` |
| What uses each port | `ss -ltnp \| grep -E ':8000\|:8001\|:8002'` |
| Size of photos | `du -sh /opt/uriel_app/data/uploads` |

## Troubleshooting

- **502 Bad Gateway:** the app is not running. Run `systemctl status uriel` and
  `journalctl -u uriel -n 50 --no-pager`.
- **"SECRET_KEY is not set" in the logs:** `.env` is missing or unreadable. Check
  `ls -l /opt/uriel_app/.env`: owner `root`, group `uriel`, mode `-rw-r-----`.
- **Owner login fails with the right password:**
  - The site must be opened over `https://`.
  - After 5 wrong tries, an IP is blocked for 15 minutes.
- **"This page has expired. Please reload it":** the page was open for longer than the login
  session, or cookies are blocked. Reload the page.
- **Photo upload fails with "413" or "too large":** more than 100 MB in one go. Upload fewer
  photos at a time.
- **Uploads fail with "permission denied" in the logs:** run
  `chown -R uriel:uriel /opt/uriel_app/data`.
- **The page has no styling:** nginx cannot read `/opt/uriel_app/static`. Run
  `chmod -R a+rX /opt/uriel_app/static && chmod a+rX /opt/uriel_app`.
- **Port 8002 is taken:** change `PORT=` in `.env` and both `proxy_pass` lines in
  `/etc/nginx/sites-available/uriel`, then `systemctl restart uriel && nginx -t && systemctl reload nginx`.

## Files

| Path | Purpose |
|---|---|
| `app.py` | Flask app: settings, security headers, error pages |
| `routes/public.py` | Public pages, photo and sample-image URLs, `/health` |
| `routes/api.py` | JSON endpoints for the request form and the dashboard |
| `routes/admin.py` | Owner login/dashboard and transformation preview |
| `utils/storage.py` | Reads and saves `data/db.json` (locked, crash-safe writes) |
| `utils/images.py` | Photo checks, smart crop to 1600 × 1200, JPEG re-save |
| `utils/auth.py` | Owner password, session, login limit |
| `templates/` | Jinja pages and shared pieces (`_macros.html`) |
| `static/js/site.js` | Photo viewer, sliders, showcase, request form |
| `static/js/admin.js` | Dashboard tabs, forms and live previews |
| `deploy/` | `server_setup.sh`, `redeploy.sh`, `backup.sh`, service and nginx files |
