# Run the three backends on one server

This folder runs the WebShield API, the HTTP server and the SplitPay API on one small Ubuntu server, with HTTPS. The sites themselves stay on Vercel.

```
internet -> Caddy (80, 443) -> webshield
                            -> http-server
                            -> splitpay -> mysql (not reachable from outside)
```

## First time

You need an Ubuntu 24.04 server with 2 GB of memory and a fixed address. Open ports 80 and 443 to everyone, and 22 only to your own address.

1. Get the code. The folder names matter.

   ```bash
   git clone https://github.com/priyanshukumarsinha/WebShield.git
   git clone https://github.com/priyanshukumarsinha/HTTP-Server.git
   git clone https://github.com/priyanshukumarsinha/SplitPay_Backend.git
   cd WebShield/deploy
   ```

2. Run `./setup.sh`. It installs Docker the first time. Log out and in, then run it again to add swap space and create `.env` with random secrets.

3. Edit `.env`. Without a domain, use names that end in [nip.io](https://nip.io), which point to the address inside them. For `203.0.113.7`, use `webshield.203-0-113-7.nip.io`.

4. Start WebShield and the HTTP server:

   ```bash
   docker compose up -d --build
   ```

5. Add SplitPay and its database when you are ready:

   ```bash
   docker compose --profile splitpay up -d --build
   ```

6. Open `https://<WEBSHIELD_HOST>/health`. The first visit can take a minute, while Caddy gets the certificate.

On Vercel, set `VITE_API_URL` for WebShield and `VITE_SERVER_URI` for SplitPay to the new `https://` addresses, without a slash at the end.

## Later

| Task | Command, in this folder |
| --- | --- |
| See what is running | `docker compose --profile splitpay ps` |
| Read the log | `docker compose logs -f webshield` |
| Update one backend | `git -C .. pull`, then `docker compose up -d --build webshield` |
| Save the database | `./backup.sh` |
| Save it every night | `crontab -e`, then add `30 20 * * * $HOME/WebShield/deploy/backup.sh` (20:30 UTC is 2:00 am in India) |
| Restore a backup | See below |

To restore, which replaces the present data:

```bash
gunzip -c ~/backups/FILE.sql.gz | docker compose --profile splitpay exec -T mysql \
  sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -usplitpay splitpay'
```

Backups are on the same server, so copy them to your own computer now and then.

`docker compose down` is safe. `docker compose down -v` also deletes the database, the shared reports and the certificates.
