# techytj.cc — deploy notes

The live site is this repo, served by GitHub Pages: push to `main` and it's up in a minute or two.
Sections 1 to 3 below are only for putting it on a server of your own.

```
techytj/
  index.html         the front page
  site.js, site.css  script and design for every page. Projects are the LIST near the top of site.js
  games/, apps/      a page for each project, written by tools/pages.py (don't edit them by hand)
  tools/pages.json   the words on those pages
  img/, icons/       pictures: img/<id>-<1..3>-<640|1280>.webp, and a QR code for each browser game
  fonts/             Readex Pro, for headings
  releases.json      versions and files, shown before (or without) GitHub. Refresh: tools/releases.py
                     (it also rewrites the pages, sitemap.xml, robots.txt and the cards in index.html)
  nana/, tssolitaire/   the browser games, put here by each game's own packaging/web/publish.sh
```

## 1. Put it on the server

```bash
sudo mkdir -p /var/www/techytj
sudo chown -R "$USER":"$USER" /var/www/techytj
scp index.html you@server:/var/www/techytj/
```

## 2. nginx

`/etc/nginx/conf.d/techytj.conf`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name techytj.cc www.techytj.cc;
    root /var/www/techytj;
    index index.html;

    # the content file must never be cached, or edits look like they did not apply
    location = /site-config.json {
        add_header Cache-Control "no-store";
    }
    location = /index.html {
        add_header Cache-Control "no-cache";
    }
    location / {
        try_files $uri $uri/ /index.html;
    }

    gzip on;
    gzip_types text/html text/css application/javascript application/json;
}
```

Then — and check the output, a reload can silently keep the old config:

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo nginx -T | grep -c techytj.cc    # must be > 0, proves the new config is live
```

## 3. HTTPS

```bash
sudo dnf install certbot python3-certbot-nginx    # or apt install
sudo certbot --nginx -d techytj.cc -d www.techytj.cc
systemctl list-timers | grep certbot             # confirm auto-renewal is armed
```

## 4. Moving the site to a different domain later

Nothing in `index.html` hardcodes the domain — it reads its own address at runtime.
Change `server_name`, re-run certbot for the new name, done.

## 5. Protecting the admin page

The admin page lives at `/#admin` inside `index.html`. A `#fragment` never reaches the
server, so nginx cannot gate it — the passphrase in the page is the only thing stopping
a visitor who guesses the URL, and anyone can read the page source.

Pick one of these:

- **Recommended.** Edit the site locally, then in the admin page use
  *Publish → Download public index.html*. That copy has the admin page cut out of it
  entirely. Keep the master copy (with admin) on your own PC, off the server.
- Or keep the full file on the server and rely on the passphrase, accepting that it only
  deters casual poking.

## 6. Editing content after launch

1. Open `https://techytj.cc/#admin` (or the local master file through
   `python3 -m http.server 8000`).
2. Edit. Changes are saved in that browser only, and a banner says so.
3. *Publish → Download site-config.json*, then:

```bash
scp site-config.json you@server:/var/www/techytj/
```

Visitors see the change on their next page load. `index.html` is untouched.

## 7. Backups

```bash
# nightly copy of the web root
0 2 * * * tar czf /backup/techytj-$(date +\%F).tar.gz /var/www/techytj
```
