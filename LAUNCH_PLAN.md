# RohanReality — Launch & Business Plan

Status as of 2026-12-05. Branch `feature/launch-ready` (uncommitted).

## 1. What the product is

A verified property marketplace for Mangalore. Sellers (owners and agents) post listings. An admin checks every listing before it goes live. Buyer enquiries go to the admin first, and the admin passes each lead to the right seller. That admin check is the main thing that sets you apart from 99acres/MagicBricks, where buyers wade through fake and stale listings.

Stack: Next.js 16 (port 3010) → Spring Boot 3 / Java 21 API (8080) → PostgreSQL 16. Photos are stored on disk at `UPLOADS_DIR`.

## 2. What was fixed for launch (all verified)

Automated end-to-end test: **50/50 passing**. It covers signup, listing, upload, approval, search, save, enquiry, assignment and the security checks below.

**Security**
- Uploads accept only real images, checked by file content (stops HTML/script uploads).
- Image path tricks no longer allow deleting or attaching other people's photos.
- Unapproved listings are hidden from the public. Only the owner and the admin can preview them.
- Blocked users are cut off immediately, even with a valid login token.
- Logins are rate-limited (8 failures per account, 30 per IP, per 15 minutes). Signup and forgot-password are rate-limited too.
- Visitors cannot fake their IP address to get around rate limits.
- The startup admin setup can no longer promote or unblock existing accounts.
- CSV exports are safe from spreadsheet formula injection.
- The frontend API proxy only forwards to known API paths.
- Hidden honeypot fields stop spam bots on the contact and enquiry forms.
- With `APP_PRODUCTION=true`, the server refuses to start with unsafe settings.

**Bugs**
- Phone-number login works.
- Listings can now expire (database constraint fixed).
- Error codes are correct (404/409/429 instead of generic 500/400).
- New listings cannot use inactive property types.

**Trust and legal**
- Removed the committee page, which exposed about 50 people's personal phone numbers.
- Removed the fake WhatsApp number, fake stats (500+, 7,000+, 32 yrs), fake testimonials and sample listings in production.
- Contact details now come from **Admin → Settings**, so nothing is hard-coded.
- Google Analytics loads only after cookie consent.
- Privacy and Terms pages have draft text written with India's data protection law (DPDP Act) in mind.

**SEO**
- Each page has its own title and description.
- The sitemap lists every live listing and locality.
- Login and signup pages are hidden from search engines.

## 3. Go-live checklist (you must do these)

| # | Task | Where |
|---|------|-------|
| 1 | Buy a domain (e.g. rohanreality.in) and a server (₹1,500–3,000/mo VPS, e.g. Hetzner, DigitalOcean or AWS Lightsail in Mumbai) | — |
| 2 | Set HTTPS with Caddy or Nginx + Let's Encrypt | server |
| 3 | Fill in `backend/.env.example` values. Set `JWT_SECRET` to a random value: `openssl rand -base64 48` | server env |
| 4 | Set up SMTP (Gmail App Password or Zoho Mail) so password resets and lead alerts work | env |
| 5 | Set `NEXT_PUBLIC_SITE_URL=https://yourdomain` and `NEXT_PUBLIC_SAMPLE_DATA=false` | frontend env |
| 6 | **Admin → Settings**: enter the real phone, WhatsApp, email, office address and RERA number | admin panel |
| 7 | Have a lawyer review the Privacy and Terms drafts (`cms_sections`) | admin panel |
| 8 | Replace placeholder photos on the current listings with real photos | seller/admin |
| 9 | Confirm the "0% Brokerage to List" and "100% Admin-Verified" claims on the home page are true, or change them | code: `app/(marketing)/page.tsx` |
| 10 | Back up the database every night (`pg_dump` cron job, plus an off-server copy) and the uploads folder | server |
| 11 | Set up Google Search Console: verify the domain and submit `/sitemap.xml` | Google |
| 12 | Set up a Google Business Profile for the office. This is the top source of local leads. | Google |
| 13 | Change the admin password after the first production login | /account |

## 4. Business model (in priority order)

1. **Free listing with paid leads (start here).** Listing stays free, which builds supply. You earn when you close a deal through your own brokerage: about 1% on sales and one month's rent on rentals. The admin-assigned enquiry model already supports this: every lead passes through you.
2. **Featured listings:** ₹499–1,999 per listing per month for the top of search results and the home page "Handpicked" section.
3. **Agent/builder subscription:** ₹2,999–9,999 per month for more listings, a verified badge, a lead dashboard and priority placement.
4. **Builder project pages:** ₹15k–50k per project launch (landing page + lead campaign).
5. **Services marketplace:** commission on home loans (bank DSA tie-up), legal checks, packers and movers, interiors and Vastu.
6. **Ads:** AdSense is already wired in. Turn it on only after traffic grows, because ads hurt trust.

**First 90 days target:** 150 verified listings, 300 enquiries per month, and your first 10 closed deals. Supply beats features: get listings first.

## 4b. Built in round 2 (2026-12-05)

- **Lead pipeline CRM** (Admin → Enquiries):
  - Every lead has a stage: New → Contacted → Visit → Negotiation → Won/Lost.
  - Each lead can carry notes and a follow-up date. Overdue follow-ups turn red.
  - Marking a lead Won records your revenue (commission). Won and Lost leads close automatically.
  - A summary strip at the top shows open leads, follow-ups due, upcoming visits, deals won, win rate and revenue won.
  - The CSV export includes all of these fields.
- **Site-visit booking:** on any listing, a buyer can tick "Book a free site visit" and pick a date and a morning, afternoon or evening slot. The lead arrives tagged `site-visit` and shows the visit date in admin.
- **Post requirement** (`/post-requirement`): buyers who can't find a match leave their budget, area and type. This is your demand list, which you use to get listings from owners.
- **Free property valuation** (`/property-valuation`): gives an instant estimate from your own listings in that area, then captures the owner as a lead. This is how you bring in sellers.
- **Home-loan help** (`/home-loan`): EMI and eligibility calculators plus a loan lead form. You earn by passing these leads to a bank partner (DSA) for a payout.

All three lead pages land in **Admin → Contact messages**, tagged `[REQUIREMENT]`, `[VALUATION]` or `[HOME LOAN]`.

## 4c. Built in round 3 (2026-12-05): Brixora plan, sales team, client room

Items taken from the Brixora plan. Sections 1 to 4b above are unchanged.

**Sales panel (`/sales`), new role `sales`**
- The admin adds sales staff in **Admin → Sales team**. Nobody can sign up as sales.
- Each lead can have one sales owner, picked in the new owner box under each lead in **Admin → Enquiries**. The seller assignment works as before.
- A sales person signs in at `/login`, lands on `/sales` and sees only their own leads:
  - **Today:** new leads not contacted yet, follow-ups due, upcoming visits, the pipeline and their average time to first reply.
  - **My leads:** filters for open, not contacted, follow-ups due, visits and all, with a stage filter and search.
  - **Lead page:** call and WhatsApp buttons, 5 ready-made WhatsApp replies (first reply, offer a visit, confirm the visit, after the visit, gone quiet), a form for stage, follow-up date, site visit and notes, and a log for calls, WhatsApp, email, visits and notes.
  - **Site visits:** upcoming visits grouped by day.
- Every lead now keeps its history: who called or sent a WhatsApp, every stage change and every assignment, each with a time. The first call, WhatsApp, email or stage change records the **time to first reply**. Admins see the same history under "History" on each lead.

**Admin → Sales team (`/admin/team`)**
- **Monday numbers** (the four from the Brixora plan): enquiries this week, other leads this week, live listings by locality, and average time to first reply.
- A table for the last 8 weeks.
- A scoreboard per sales person: open leads, follow-ups due, deals won, win rate, commission earned and time to first reply.
- A form to add a sales person.

**Client room (`/account`)**
- Saved searches with alerts:
  - On `/listings`, "Save this search" stores the filters.
  - Every hour (`app.saved-search.cron`) the server finds live listings that match and were added or updated since the last check.
  - It sends one notification (in-app, plus email when SMTP is on).
  - Buyers can switch alerts off or delete a search under **Account → Searches**.
- Enquiries show their progress in plain words (Received, We have been in touch, Visit booked, In discussion, Closed) and the date of the site visit.

**Website (Brixora phases 0–6)**
- Security headers and CSP in `next.config.ts`.
- Branded error pages, an app icon, a web manifest and a default share image.
- `/faq` with FAQ structured data, linked from the footer and the sitemap.
- Dates shown in Indian time.
- Property pages gained an approximate map, native share and "Report this listing", which arrives in Contact inbox tagged `[REPORT]`.
- GA4 events: generate_lead, whatsapp_click, phone_click, add_to_wishlist, share, listing_posted.
- On phones, filters open in a sheet and the filter chips can be removed one by one.
- A "Market snapshot" on each locality page.

**Database:** migration `V15__sales_team_and_saved_searches.sql` adds the `sales` role, the sales owner and first-contact time on enquiries, `enquiry_activities` and `saved_searches`. It runs on the next API start.

**Still to do from the Brixora plan (you):**
- Real photos and testimonials.
- Verification checklist and photo standard.
- Fee page.
- Google Business Profile.
- Meta and Google ads.
- Locality guide text (schools, hospitals, commute).
- Buying and renting guides.

**Still to do (developer):**
- WhatsApp Business API to send replies automatically. Today the replies open WhatsApp on the sales person's phone.
- Push alerts for the installed app.
- Owner dashboard with views per listing.
- Kannada and Tulu for the post-a-property flow.

## 4d. Built in round 4 (2026-12-05): finishing pass

**Fixed**
- The production build failed (`next build`). It now passes. The cause also broke two pages in use: admin "review listing" and seller "edit listing" could not read the listing id.
- Next.js upgraded 16.1.7 → 16.5.0 (critical security fix). Production dependencies: 0 known vulnerabilities (was 28). `shadcn` moved to devDependencies (build-time only).
- Code checks: ESLint 0 problems (was 133), TypeScript clean.
- Test entries ("CRUD Test…", "Test2u", "T2u") hidden from public filters (set inactive, not deleted).

**Security**
- Changing a password signs out every other device (`users.tokens_valid_after`, migration V16). The person who changed it stays signed in.
- Changing the email on a seller profile asks for the current password.
- Deleting a listing hides it (`properties.deleted_at`). Its enquiries, views and history are kept, and its web address stays reserved.

**New for visitors**
- `/map`: map search with price pins, buy/rent and type filters (Leaflet + OpenStreetMap; pins show the approximate area).
- Price trend on every locality page: average ₹/sq ft per month over 12 months, plus average rent.
- Listing badges: New (last 7 days), By owner / By agent, Under construction.
- `/nri`: guide for NRIs and OCI cardholders (FEMA basics, payment, power of attorney).
- `/projects/<name>`: a page for each Rohan project (sample details; see 4e).
- Installable on phones: service worker + offline page (production builds only).

**New for owners and buyers**
- 7 days before a listing expires the owner gets an alert and email: "Is it still available?". One tap on **Still available** in My listings keeps it live for 90 more days without re-approval. Expired listings show a **Renew** button.
- Buyers: new **Profile** tab in My account (name, mobile, password).
- Admin can run the daily listing upkeep on demand: `POST /api/admin/jobs/listing-upkeep`.

**Faster**
- Listing cards load cover photo and poster type for a whole page in one query (was one query per card).

## 4d-2. Round 5 (2026-12-05): phone usability
- Property page on phones: fixed bottom bar with WhatsApp, Call and Enquire. WhatsApp and Call show only once Admin → Settings has a phone and WhatsApp number.
- The WhatsApp button now opens a chat with the business number. Before, it opened the share picker.
- The bottom tab bar is Browse, Map, List, Saved and Account. It hides on property pages so the contact bar has room.
- Listings page: a "Map view" link keeps the current buy/rent and type filters.
- Migration V18 gives each locality a centre point, so listings without exact coordinates still appear on the map near their area.
- Fixed a hydration warning from the scroll animation: it now marks elements with `data-visible` instead of a class.

## 4f. Round 6 (2026-12-07): the 17 Brixora features

Every feature Brixora's audit and plan listed that propertyWeb lacked. Status is filled in after testing.

| # | Feature | What it does | Who acts |
|---|---|---|---|
| 1 | WhatsApp OTP login | Log in with a 6-digit code sent on WhatsApp; new phone numbers get a buyer account | Owner: set up the WhatsApp Cloud API (see setup below) |
| 2 | 6-step post-a-property form | Basics → Location → Details → Price → Photos & media → Review; draft saved on the device | — |
| 3 | Verification record | Admin ticks title deed, khata, EC, tax receipts, approvals, site visit; listing shows "Verified by RohanReality on <date>" | Admin, per listing |
| 4 | Available from | Move-in date on rental listings | Seller |
| 5 | Listing codes | Every listing gets a code like RR-2026-0042; searchable | — |
| 6 | Google structured data | Company and RERA details, breadcrumbs | Owner: fill RERA in Admin → Settings |
| 7 | Meta Pixel | Facebook/Instagram ad tracking, only after the visitor consents | Owner: set NEXT_PUBLIC_META_PIXEL_ID |
| 8 | Skip-to-content link | Keyboard and screen-reader access | — |
| 9 | Fees page | /fees explains brokerage; amounts editable in admin | Owner: set the real fees |
| 10 | Video and floor plans | YouTube/Vimeo walkthrough and up to 6 floor-plan images per listing | Seller |
| 11 | Price check for owners | Shows the price range of similar live listings and where the owner's price sits | — |
| 12 | Push notifications | Alerts on phone/laptop for new enquiries, approvals and lead reminders | Users turn on "Alerts" once per device |
| 13 | Guides and builders | Buying, registration, stamp duty, loans, renting and NRI guides; builder pages | Owner: review guide text and builder names |
| 14 | Send test email | Admin → Settings checks email works | Owner: set MAIL_* settings |
| 15 | Kannada and Tulu | Language switch on the post-a-property form | Native speaker review before launch |
| 16 | Blurred photo placeholders | Soft placeholder while photos load | — |
| 17 | Automatic WhatsApp follow-ups | Day after a site visit and after 3 quiet days: reminder to the sales person, WhatsApp to the buyer | Owner: WhatsApp templates approved by Meta |

Status 2026-12-07: all 17 built, tested (61 existing + 28 new checks pass) and live locally.

### Setup the owner must do before launch
- **WhatsApp Cloud API** (features 1 and 17): Meta Business account, verified business number, and three approved templates:
  - `WHATSAPP_OTP_TEMPLATE`: Authentication category with a "Copy code" button (code is {{1}}).
  - `WHATSAPP_FOLLOWUP_TEMPLATE`: Utility, {{1}} buyer name, {{2}} property title, e.g. "Hi {{1}}, how did your visit to {{2}} go?"
  - `WHATSAPP_NUDGE_TEMPLATE`: same two variables.
  - Plus `WHATSAPP_TOKEN` (permanent System User token), `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_LANG` (default en).
  - Until set, OTP login answers "WhatsApp login is not set up yet" and follow-ups only remind staff in the app and by push.
- **OTP demo mode**: `OTP_DEV_ECHO=true` shows the code on screen. Local demo only; never set it on the real server (it is ignored when `APP_PRODUCTION=true`).
- **Email**: `MAIL_ENABLED=true`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (Gmail App Password), `MAIL_FROM`; then Admin → Settings → Send test email.
- **Meta Pixel**: `NEXT_PUBLIC_META_PIXEL_ID` on the website server. Loads only after the visitor clicks Accept on the cookie banner.
- **Push**: works as is (keys generated and stored in the database). Set `PUSH_VAPID_SUBJECT=mailto:<your email>`. Don't change the keys later or existing devices stop getting alerts.
- **Follow-ups**: run hourly 9am–8pm IST; `FOLLOWUPS_ENABLED=false` pauses them. Admin can run them any time.
- **Content**: real fees in Admin → Fees (tick "final"), RERA/phone/WhatsApp in Admin → Settings, review of guide text, Kannada/Tulu wording.

### Known limits
- "Verified" badge now needs a verification record; older listings show it once admin ticks the checklist.
- Price check compares price per sq ft only (not bedrooms).
- People who sign up by OTP have no password; they keep using OTP.
- Builders page lists only Rohan Corporation until other projects name their builder.

## 4e. Sample data (remove or replace before launch)

- 24 sample listings (tagged `extra_fields.sample`), 16 sample enquiries (messages end "(sample)"), stock photos from Unsplash on all listings.
- Project details in `propertyweb/src/lib/project-samples.ts` and photos in `public/projects/` are placeholders, not company facts.
- Remove: `psql -h localhost -U postgres -d propertyweb -f scripts/remove-sample-data.sql`. Full undo: restore `_backups/propertyweb-db-before-dummy-2026-12-05.sql.gz`.

## 5. Product roadmap

**Phase 1: first 30 days after launch**
- WhatsApp click-to-chat for each lead, plus an admin alert on WhatsApp (via the WhatsApp Business API or Interakt/Wati).
- OTP login by phone. Indian users prefer it to passwords (MSG91 or 2Factor).
- "Schedule a site visit" button that creates a lead with a date.
- Listing badges: "RERA", "Owner", "Agent", "Verified on site".
- Lead status in the admin panel: new, contacted, visit, negotiation, closed, lost. This is your mini-CRM and your revenue tracker.

**Phase 2: 30–90 days**
- Map search (Leaflet map explorer, already built in ronson-site).
- Saved-search email/WhatsApp alerts ("new 2BHK in Kadri under ₹60L").
- Locality guides: one SEO page per area with prices, schools, hospitals and commute. This is the main source of free Google traffic.
- Price-trend charts per locality from your own listing data.
- Store photos on S3 or Cloudflare R2 with a CDN, and generate thumbnails automatically.
- Payments (Razorpay) for featured listings.

**Phase 3: 90+ days**
- Kannada / Konkani / Malayalam UI.
- Progressive web app (installable on phones).
- Builder project microsites.
- Home-loan EMI calculator and eligibility leads.
- NRI section (Gulf-based Mangaloreans are a big buyer segment).
- Auto-expire stale listings with a "still available?" WhatsApp ping.

## 5b. Growth playbook (what to do every week)

**Getting listings (supply) comes first. Buyers follow listings.**
1. Walk Kadri, Bejai, Kankanady, Valencia and Kodialbail. Photograph every "For Sale" and "To-Let" board, call the owner, and offer a free listing with professional photos.
2. Sign up 20 local brokers. Give them free listings for 3 months, then charge ₹2,999/month.
3. Builders: offer a "verified project page + 30 leads" package for ₹25k.
4. Every `[VALUATION]` lead is an owner who might sell. Call within 1 hour.

**Getting buyers (demand)**
1. Run a WhatsApp Channel and Instagram account posting 1 property reel per day (vertical walkthrough + price + area). Real estate reels get very good reach in tier-2 cities.
2. Build Facebook groups such as "Mangalore Flats for Rent" and "Mangalore Properties". Post daily and link back to the site.
3. NRI audience: Mangaloreans in the Gulf (Dubai, Qatar, Kuwait). Run Meta ads targeting people from Mangalore living in the UAE, with a video-call site visit offer.
4. Locality SEO pages: write "Living in Kadri: prices, schools, commute" articles. Over 6 months these bring free traffic.
5. Google Business Profile: post weekly and ask every closed client for a review.

**Converting leads to money (use the new CRM)**
- Call every new lead within 15 minutes. Speed wins real estate leads.
- Move each lead to Contacted the same day, and set a follow-up date on every open lead.
- Aim for 1 deal won per 25–30 leads. Each sale at 1% of a ₹60L flat brings ₹60k.
- Review the summary strip every Monday: open leads, overdue follow-ups, win rate.

**Revenue math (realistic year 1)**

| Stream | Monthly target by month 12 | ₹/month |
|---|---|---|
| Brokerage: 4 sales × ₹50k + 6 rentals × ₹15k | | ₹2.9L |
| Featured listings: 30 × ₹999 | | ₹30k |
| Broker subscriptions: 15 × ₹2,999 | | ₹45k |
| Home-loan DSA payouts: 3 × ₹20k | | ₹60k |
| **Total** | | **≈ ₹4.2L/month** |

**Ideas for later**
- Rental management service: collect rent, inspections and maintenance for NRI owners at 8–10% of rent. Recurring income.
- Tenant verification: police verification plus rent agreement drafting, ₹1,500 each.
- "Verified on site" badge: you visit and shoot video for ₹999, paid by the seller.
- Investor alerts for plots and agricultural land near new highways or the airport (paid newsletter).
- Interior and Vastu partner referrals at a 10% commission.

## 6. Technical debt (known, not blocking launch)

- The rate limiter keeps counts in memory, so it works on one server only. Move it to Redis if you run more than one API server.
- The hero video is loaded from an outside host. Host it yourself or compress it.
- No automated tests on the backend yet. Start with auth, enquiries and the seller listing flow.
- Done in round 4: soft delete, password change signs out other sessions, email change needs the password, N+1 on listing cards, `middleware.ts` renamed to `proxy.ts`, lint clean.

## 7. Run locally

```bash
# API
cd backend && JAVA_HOME=/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home \
  CORS_ALLOWED_ORIGINS=http://localhost:3010 FRONTEND_BASE_URL=http://localhost:3010 mvn spring-boot:run
# Web
cd propertyweb && npx next dev -p 3010
```

Admin login: `admin@mangalorehomes.local`. Change the email and password before going live.

## 4g. Round 2 additions (7 Dec 2026)
- Buyer price check and listing particulars (facing, age, floor, maintenance, 3D tour) on property pages; gallery thumbnails and keyboard arrows.
- Locality area guides (V21; seeded for Kadri, Hampankatta, Bejai — **have someone local check these facts before launch**), locality share images, map clustering, home "On the record" numbers.
- Team profiles (Admin → Team profiles, phones never public), Google rating badge, sales quick WhatsApp replies.
- Fixed: photo uploads through the website failed (the relay dropped the upload format); every seller upload now works.
- Fixed: occasional "hydration" console warning from the scroll animations.
- Tests: 61/61 core, 27/28 feature (email is off until MAIL_ENABLED is set), 20/20 round 2, 20/20 browser click-through.

## 4h. Launch hardening and growth features (8 Dec 2026)

Still pending (need accounts): **SMS/WhatsApp OTP** and **email** (`MAIL_ENABLED`).

| Feature | How to use it |
|---|---|
| Tests in the repo | `ADMIN_PASSWORD=… ./tests/e2e/run-all.sh`: 6 suites, about 250 checks, and it removes its own test data afterwards |
| Nightly backup | `scripts/backup.sh` saves the database and photos to `~/RohanReality-backups` and keeps 14 days. To schedule it at 2 AM: `cp scripts/com.rohanreality.backup.plist ~/Library/LaunchAgents/ && launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.rohanreality.backup.plist` |
| Go-live checklist | Load the production settings, then run `scripts/go-live-check.sh`. It prints PASS/FAIL for every launch requirement. |
| Remove demo accounts | `scripts/remove-demo-accounts.sql`. Their listings move to the admin account. |
| Photo shrinking | Uploads are cut to 2000 px, rotated upright, and stripped of EXIF/GPS. Nothing to set up. |
| Map background | `NEXT_PUBLIC_MAP_TILE_URL` (e.g. MapTiler with a key). If a network blocks tiles, the map now says so instead of showing grey. |
| Price-drop alerts | Automatic, every 15 minutes. People who saved a listing get an in-app and push alert when its live price drops (email too once mail is on). |
| Paid featured listings | Admin → property → Edit → Featured for 7/15/30/90 days. The badge ends on its own and the owner is told. Payment collection is still manual. |
| CRM (Leadrat) | `LEAD_WEBHOOK_URL`, plus optional `LEAD_WEBHOOK_HEADER="API-Key: …"` and `LEAD_WEBHOOK_SECRET`. Every enquiry and contact message is POSTed as JSON, with 3 tries. |
| Error monitoring | Admin → System → Site errors shows browser crashes and server 500s, with repeats grouped and counted. |
| Area × type SEO pages | `/locality/kadri/apartment` and similar. These are linked from each area page and listed in the sitemap; pages with no listings are not indexed. |

Fixed along the way: the listing-expiry job never notified owners, because it read the owner id from a lazy proxy.
Not done: a Kannada version. It needs a native translator for real-estate and legal wording, and a machine translation would look worse than English only.
