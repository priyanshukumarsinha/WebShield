# Load test of the API

Measured on 24 December 2026 with [wrk](https://github.com/wg/wrk).

**Machine:** a cloud computer with 2 cores (Intel Xeon, 2.1 GHz), 7 GB of memory and Linux 6.18. The API and wrk ran on the same machine and shared the two cores, so nothing here includes a real network.

**Setup:** one Node.js 22 process. The outside services were replaced by stand-ins, because a load test must not flood other people's websites. So this measures WebShield itself, not how fast a real scan is. Each line is the middle of three runs of 10 seconds. No request in these runs failed.

| Request | Clients at once | Requests a second | Half answered within | 99% answered within |
| --- | --- | --- | --- | --- |
| A site scanned in the last 10 minutes | 10 | 9,100 | 0.9 ms | 7.9 ms |
| | 100 | 9,100 | 9.6 ms | 25 ms |
| Open a shared report | 10 | 4,700 | 1.9 ms | 9.8 ms |
| | 100 | 4,600 | 20 ms | 107 ms |
| A new site, where every check takes 1 second | 100 | 90 | 1.0 s | 1.1 s |
| | 500 | 447 | 1.0 s | 1.1 s |

- **Waiting is cheap.** 500 scans at once took the same second as one scan, because the checks run side by side and Node.js does other work while it waits.
- **In real use the outside services are the limit.** They are slower than the stand-ins, and most allow only so many requests.
- **The scan limit works.** One visitor who asked for 15 scans in a row got 10 answers and 5 refusals (429).

## What the test found

**Sharing was slow with many saved reports, and could fail.** After every share, the API looked at all saved reports to delete old ones. When two people shared at the same moment, one could look at a file the other had just deleted, and got an error. Now it cleans up at most once a minute.

| Sharing with 5,000 saved reports, 10 clients | Requests a second | Half answered within |
| --- | --- | --- |
| Before | 10, and 1 error in 312 requests | 920 ms |
| After | 4,650, no errors | 1.8 ms |

## Run it yourself

In `BE`, start the API with stand-in checks that take one second, then measure it:

```bash
node scripts/loadServer.js 1000 &
wrk -t1 -c100 -d10s --latency -s scripts/loadTest.lua http://127.0.0.1:3000
```

Your numbers will differ with your machine.
