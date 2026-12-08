# RohanReality — client demo script

Website: http://localhost:3010  (keep the backend on 8080 and the website on 3010 running)

## Logins

| Role | Login | Password |
|---|---|---|
| Admin | admin@mangalorehomes.local | (ask the project owner) |
| Seller (owner) | demo.seller@rohanreality.test | Demo#2026 |
| Buyer | demo.buyer@rohanreality.test | Demo#2026 |
| Sales team | demo.sales@rohanreality.test | Demo#2026 |

Tip: use a normal Chrome window for admin and an Incognito window for seller/buyer/sales, so you can switch without logging out.

## Before the client arrives (5 min)
1. Admin → Settings: fill in phone and WhatsApp numbers (this shows the WhatsApp/Call buttons on phones).
2. Open the home page once so it is warmed up (first load in dev mode is slow).
3. Have a photo ready on the laptop to upload during the "post a property" step.

## Demo flow (about 20 min)

**1. Buyer side — the public website (5 min)**
- Home page: hero search, featured homes, localities, projects.
- Listings: filter Buy/Rent, type, budget, bedrooms. Point out the "New", "By owner" and "Under construction" tags.
- Open a property: photo gallery, details, amenities, similar homes, the enquiry form with a site-visit date.
- Map: /map shows homes as price pins; click one.
- Locality page (e.g. Kadri): price-per-sq-ft trend chart.
- Projects and NRI Corner pages.
- On a phone (or Chrome DevTools phone view): bottom tabs, and WhatsApp / Call / Enquire bar on a property.

**2. Buyer account (3 min)** — log in as the buyer
- Save a home (heart), see it under Saved.
- Saved searches with alerts.
- My enquiries, Profile tab (change name/phone/password).

**3. Seller posts a property (4 min)** — log in as the seller
- Seller panel → Add Property: fill the details, upload a photo, submit. It goes to "Pending review".
- My Properties: status, "Live until" date, Renew / Still available.
- Enquiries: leads that admin has passed on (one is already there).

**4. Admin approves and manages (5 min)** — log in as admin
- Dashboard: daily ledger (pending, live, new enquiries, members).
- Properties: open the seller's new listing → Approve → Feature. Then show it live on the website and on the map.
- Enquiries: pipeline stages, assign a lead to the sales team or to the seller, export to CSV.
- Sales team, Reports, Users, Contact inbox.
- Content: Homepage banners, testimonials, SEO pages, Locations, Property types, Amenities.

**5. Sales team (3 min)** — log in as sales
- "Your day": new leads, follow-ups, visits.
- Open the lead "Demo Buyer": log a call, move the stage (Contacted → Visit scheduled → Negotiation → Won).
- Back as admin: the lead history shows every step.

## New features to show (5 min)
- **Property page** (3 BHK Sea-View Apartment, Kadri Hills): listing code RR-2026-0042 with copy button, "Verified by RohanReality" badge and the documents checked, price per sq ft, EMI.
- **Admin → Properties → open a listing**: Verification checklist (title deed, khata, EC…) → Mark verified.
- **Seller → Add Property**: the 6-step form; switch language to ಕನ್ನಡ / ತುಳು at the top; close and reopen to show the draft is saved.
- **Seller → My Properties → Price check**: price range of similar homes.
- **Login → Login with WhatsApp OTP**: enter 9811100002; in demo mode the code shows on screen (real WhatsApp after the Meta account is set up).
- **Seller → Profile / Sales → Today**: "Turn on alerts" for push notifications.
- **Admin → Settings**: messaging status and Send test email. **Admin → Fees**: edit fees shown on /fees.
- **Public**: /guides (buying, stamp duty, loans, renting, NRI), /builders, /fees.
- **Sales lead history**: "Automatic" entries from the follow-up job.
- **Property page extras**: "Price check" line (how the price compares with similar homes), facing / age / floor / maintenance particulars, 3D tour link when given, gallery with thumbnails and arrow keys.
- **Locality page (Kadri, Hampankatta, Bejai)**: "Area guide" with schools, hospitals, commute and upcoming projects; edit in Admin → Locations.
- **Home page**: "On the record" numbers band (live listings, verified, enquiries handled, site visits).
- **Map**: nearby pins group into clusters when zoomed out.
- **About page**: "Meet the team" (edit in Admin → Team profiles; phone numbers stay internal). Google rating badge in footer once filled in Admin → Settings.
- **Sales → open a lead**: quick WhatsApp replies (ready-made messages).

## If something goes wrong
- Map shows pins on a plain grey background: the office firewall (Fortinet) blocks the map servers. Run the demo on a phone hotspot or home Wi-Fi, or ask IT to allow tile.openstreetmap.org. The site itself is fine.
- WhatsApp OTP says "Too many codes": the limit is 5 codes per number per hour (on purpose). Use another number or wait.
- Page shows "loading" for long on first visit: wait a few seconds, it is compiling (dev mode only).
- Logged out unexpectedly: changing a password signs out other devices. Just log in again.
- Nothing loads at all: restart both servers —
  - Backend: `cd ~/Documents/Ajith/propertyWeb/backend && SPRING_FLYWAY_OUT_OF_ORDER=true OTP_DEV_ECHO=true JAVA_HOME=/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home CORS_ALLOWED_ORIGINS=http://localhost:3010 FRONTEND_BASE_URL=http://localhost:3010 mvn -o spring-boot:run`
  - Website: `cd ~/Documents/Ajith/propertyWeb/propertyweb && npx next dev -p 3010`
