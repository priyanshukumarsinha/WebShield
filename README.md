# WebShield

WebShield looks at a website's domain and gives it a risk score, with a reason for each point.

> **Status: in progress.** Some checks still return placeholder values, so do not rely on the score yet. The table below shows which ones are real.

## Checks

| Check | Source | State |
| --- | --- | --- |
| Safe Browsing | Google Safe Browsing API | Real, needs a key |
| VirusTotal | VirusTotal API | Real, needs a key |
| Known phishing domains | Phishing.Database public list | Real |
| Domain age | WHOIS | Real |
| DNS, SPF and DMARC | DNS lookup | Real |
| Certificate | TLS connection | Real |
| Security headers | HTTP response | Real |
| Blacklist and network owner | | Placeholder |
| Redirects, forms and scripts | | Placeholder |
| Popularity rank | | Placeholder |
| OpenPhish and URLhaus | | Placeholder |

## How it works

```
React site  ->  GET /score?domain=example.com  ->  Express API
                                                     |- runs all checks at the same time
                                                     |- adds points for each risk found
                                                     '- returns the score and the reasons
```

- `FE/`: React, TypeScript, Vite and Tailwind CSS
- `BE/src/services/checks/`: one file for each check
- `BE/src/services/scoring.js`: turns results into points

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

The API reads these from `BE/.env`. Checks without a key are skipped.

| Name | Purpose |
| --- | --- |
| `PORT` | API port, 3000 by default |
| `GOOGLE_SAFE_BROWSING_KEY` | Google Safe Browsing |
| `VIRUSTOTAL_API_KEY` | VirusTotal |

## Next

- Replace the placeholder checks with real ones
- Make the score repeatable, with tests
- Scan history and a report link

## Team

Started as a hackathon project by Priyanshu Kumar Sinha, Sneha, Vishrutha and Adithi.
