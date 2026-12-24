# WebShield

WebShield looks at a website's domain and gives it a risk score, with a reason for each point.

> **Status: in progress.** The score is a guide, not proof. A new scam can score low, and an honest site can score a few points.

## Checks

| Check | Source | Points |
| --- | --- | --- |
| Google Safe Browsing | Google API, needs a key | 50 |
| Known phishing domains | Phishing.Database public list | 40 |
| OpenPhish and URLhaus | Public lists | 40 each |
| VirusTotal | VirusTotal API, needs a key | 15, or 40 for more than two engines |
| Server address on a blacklist | Spamhaus | 20 |
| Domain less than 60 days old | WHOIS | 20 |
| Certificate that browsers do not trust | TLS connection | 20 |
| Certificate that expires within a week | TLS connection | 15 |
| Site opens without HTTPS | The page | 15 |
| Hidden scripts, or forms that send data elsewhere | The page | 15 each |
| More than three redirects | The page | 10 |
| No SPF, DMARC, HSTS or CSP | DNS and the page | 3 each |
| No X-Frame-Options | The page | 2 |

The Tranco popularity rank is shown but adds no points. 25 or less is low risk, 50 or less medium, 75 or less high.

- A check that fails adds no points and is listed as "not checked".
- The exact address is checked, not only the main domain. On platforms where anyone can get an address, such as `vercel.app`, the age and rank of the platform are left out.
- The scanner refuses private addresses, even through a redirect.

## How it works

```
React site  ->  GET  /score?domain=example.com  ->  Express API
                                                     |- runs all checks at the same time
                                                     |- adds points for each risk found
                                                     '- keeps the result for ten minutes
            ->  POST /reports/:id                   saves that result for 30 days
            ->  GET  /reports/:id                   opens a shared report
```

- `FE/`: React, TypeScript, Vite and Tailwind CSS
- `BE/src/services/checks/`: one file for each check
- `BE/src/services/scoring.js`: turns results into points
- Each visitor can scan ten times a minute. Recent scans stay in the visitor's own browser.

## Run it

You need Node.js 20 or later.

```bash
# API
cd BE
npm install
npm start          # http://localhost:3000

# Site, in a second terminal
cd FE
npm install
npm run dev
```

The API reads these from `BE/.env`. Copy `BE/.env.sample` to start. Checks without a key are listed as "not checked".

| Name | Purpose |
| --- | --- |
| `PORT` | API port, 3000 by default |
| `GOOGLE_SAFE_BROWSING_KEY` | Google Safe Browsing |
| `VIRUSTOTAL_API_KEY` | VirusTotal |
| `TRUST_PROXY` | Number of proxies in front of the API, 0 by default |
| `REPORTS_DIR` | Folder for shared reports, `BE/reports` by default |

When the site is online, build it with `VITE_API_URL` set to the address of the API.

## Put it online

[deploy/README.md](deploy/README.md) runs the API on a small server with Docker and HTTPS.

## Tests

Run `npm test` in `BE` and in `FE`. They need no keys and no internet.

To look for false alarms on real sites, run `node scripts/checkList.js` in `BE`. This one uses the internet.

Speed measurements, with the setup and what they mean, are in [docs/LOAD_TEST.md](docs/LOAD_TEST.md).

## Known limits

- Shared reports are files on the server, so it needs a disk that is kept. A serverless host would lose them.
- The scan limit is counted in memory, by one server.
- The public lists hold pages that someone reported. A shared address such as `docs.google.com` can be on a list because of one page.

## Team

Started as a hackathon project by Priyanshu Kumar Sinha, Sneha, Vishrutha and Adithi.
