# End-to-end tests

Black-box tests that run against a running RohanReality stack (website on
`:3010`, API on `:8080`, local Postgres `propertyweb`).

| Suite | What it covers |
|---|---|
| `core.mjs` | Sign-up/login per role, listing create → approve → publish, enquiries, sales leads, public pages |
| `features.mjs` | Saved searches, notifications, compare, valuation, requirements, admin tools |
| `round2.mjs` | Team page, share images, map, about/contact, property facing/age |
| `flows.mjs` | Real browser click-throughs (needs Google Chrome) |
| `deep.mjs` | Every page and API route, role permissions, upkeep jobs |

```bash
ADMIN_PASSWORD='…' ./tests/e2e/run-all.sh
```

`run-all.sh` records the highest property id and listing-code sequence before
running and puts them back afterwards with `cleanup.sql`, so demo data is not
left behind. Uploaded test photos stay in the uploads folder.

OTP sends are rate limited (5 per number per hour); the runner clears
`otp_codes` first. The backend must run with `OTP_DEV_ECHO=true` for the OTP
tests.
