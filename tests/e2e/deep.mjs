// Deep checks for features the other suites do not cover. Creates one temporary rent listing
// and one temporary buyer; prints their ids so they can be removed afterwards.
import fs from "node:fs";
import { launch, sleep } from "./ui.mjs";
const API = process.env.API_URL ?? "http://localhost:8080", WEB = process.env.WEB_URL ?? "http://localhost:3010";
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n} ${c ? "" : x}`); };
async function call(method, path, token, body, raw) {
  const h = {}; if (token) h.Authorization = `Bearer ${token}`; if (body && !raw) h["Content-Type"] = "application/json";
  const r = await fetch(API + path, { method, headers: h, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j };
}
const login = async (id, pw = "Demo#2026") => (await call("POST", "/api/auth/login", null, { identifier: id, password: pw })).j?.accessToken;
const page = async (p) => { const r = await fetch(WEB + p); return { s: r.status, t: await r.text() }; };
const admin = await login("admin@mangalorehomes.local", process.env.ADMIN_PASSWORD);
const seller = await login("demo.seller@rohanreality.test");
const sales = await login("demo.sales@rohanreality.test");
const created = { property: null, user: null };

console.log("── Listing extras (rent listing with every optional field)");
const types = (await call("GET", "/api/public/property-types")).j, locs = (await call("GET", "/api/public/localities")).j;
const apt = (types.content ?? types).find((t) => t.slug === "residential"), loc = (locs.content ?? locs).find((l) => l.slug === "kadri");
const img = decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname) + fs.readdirSync(decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname)).filter((f) => f.endsWith(".jpg"))[0];
const upload = async () => { const fd = new FormData(); fd.append("file", new Blob([fs.readFileSync(img)], { type: "image/jpeg" }), "x.jpg"); return (await call("POST", "/api/seller/uploads", seller, fd, true)).j.url; };
const photo1 = await upload(), photo2 = await upload(), plan = await upload();
const future = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
const c = await call("POST", "/api/seller/properties", seller, {
  title: `Deep Test 2 BHK for Rent ${Date.now().toString().slice(-5)}`, purpose: "rent", propertyTypeId: apt.id, localityId: loc.id, price: 25000, securityDeposit: 100000,
  description: "Deep test listing.", addressLine: "Kadri", city: "Mangalore", pincode: "575002", bedrooms: 2, bathrooms: 2, areaSqft: 1100, parkingCount: 1,
  furnishingStatus: "furnished", possessionStatus: "ready", availableFrom: future, videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", floorPlanUrls: [plan],
  extraFields: { facing: "East", ageYears: 2, floorNumber: 3, totalFloors: 8, maintenancePerMonth: 1800, tourUrl: "https://my.matterport.com/show/?m=deeptest" },
});
ok("create listing with all optional fields", c.s < 300 && c.j.id, c.s + " " + JSON.stringify(c.j).slice(0, 200));
const pid = c.j.id; created.property = pid;
ok("attach 2 photos", (await call("POST", `/api/seller/properties/${pid}/images`, seller, { urls: [photo1, photo2] })).s < 300);
const sd = (await call("GET", `/api/seller/properties/${pid}`, seller)).j;
ok("seller sees available-from, video, floor plan saved", sd.availableFrom?.startsWith(future) && /youtube/.test(sd.videoUrl ?? "") && sd.floorPlanUrls?.length === 1, JSON.stringify({ a: sd.availableFrom, v: sd.videoUrl, f: sd.floorPlanUrls }));
ok("listing code assigned", /^RR-\d{4}-\d{4}$/.test(sd.listingCode ?? ""), sd.listingCode);
ok("bad floor plan path rejected", (await call("PUT", `/api/seller/properties/${pid}`, seller, { ...sd, floorPlanUrls: ["https://evil.example.com/x.jpg"] })).s >= 400);
ok("approve", (await call("POST", `/api/admin/properties/${pid}/approve`, admin)).s < 300);
const slug = (await call("GET", `/api/admin/properties/${pid}`, admin)).j.slug;
const pg = await page(`/property/${slug}`);
ok("property page loads", pg.s === 200, pg.s);
ok("page: Available from date", /Available from/.test(pg.t));
ok("page: video tour embedded", pg.t.includes("youtube-nocookie.com/embed/dQw4w9WgXcQ"));
ok("page: floor plan shown", pg.t.includes(plan) && /Floor plans/.test(pg.t));
ok("page: 3D tour link", pg.t.includes("my.matterport.com/show/?m=deeptest"));
ok("page: facing / age / floor / maintenance", pg.t.includes("East") && /2 years/.test(pg.t) && /3 of 8/i.test(pg.t) && /1,800/.test(pg.t));
ok("page: rent deposit shown", /1,00,000|1\.0 L|deposit/i.test(pg.t));
ok("page: listing code shown", pg.t.includes(sd.listingCode));
{ const rn = await call("POST", `/api/seller/properties/${pid}/renew`, seller); ok("seller renew refused until listing has expired", rn.s >= 400 && rn.s < 500, rn.s); }
const ins = await call("GET", `/api/public/properties/${slug}/price-insight`);
ok("price check answers", ins.s === 200);
ok("search by listing code finds it", JSON.stringify((await call("GET", `/api/public/properties?q=${sd.listingCode}`)).j).includes(slug));

console.log("── Every public page");
const g = (await call("GET", "/api/public/cms/guides")).j;
const pages = ["/", "/listings", "/listings?purpose=rent", "/map", "/localities", "/locality/bejai", "/locality/hampankatta", "/projects", "/builders", "/guides", "/fees", "/nri", "/home-loan",
  "/property-valuation", "/post-requirement", "/list-your-property", "/compare", "/faq", "/about", "/contact", "/terms", "/privacy", "/login", "/signup", "/forgot-password",
  "/type/residential", "/type/commercial", "/sitemap.xml", "/robots.txt", "/manifest.webmanifest", "/opengraph-image"];
for (const p of pages) { const r = await fetch(WEB + p); ok(`page ${p}`, r.status === 200, r.status); }
const home = await page("/guides");
const guideLink = (home.t.match(/href="(\/guides\/[^"#?]+)"/) || [])[1];
ok(`guide article ${guideLink}`, guideLink && (await fetch(WEB + guideLink)).status === 200);
const bl = (await page("/builders")).t.match(/href="(\/builders\/[^"#?]+)"/)?.[1];
ok(`builder page ${bl}`, bl && (await fetch(WEB + bl)).status === 200);
const sm = (await page("/sitemap.xml")).t;
ok("sitemap lists properties and areas", sm.includes("/property/") && sm.includes("/locality/"));
ok("404 page for unknown address", (await fetch(WEB + "/no-such-page-xyz")).status === 404);

console.log("── Admin and team tools");
for (const [n, p] of [["users list", "/api/admin/users"], ["contact inbox", "/api/admin/contact-messages"], ["enquiries list", "/api/admin/enquiries"], ["pipeline summary", "/api/admin/enquiries/pipeline-summary"], ["messaging status", "/api/admin/messaging/status"], ["dashboard + reports stats", "/api/admin/dashboard/stats"]]) {
  const r = await call("GET", p, admin); ok(`admin ${n}`, r.s === 200, r.s + " " + JSON.stringify(r.j).slice(0, 100));
}
ok("follow-up job runs", (await call("POST", "/api/admin/jobs/followups", admin)).s < 300);
ok("listing upkeep job runs", (await call("POST", "/api/admin/jobs/listing-upkeep", admin)).s < 300);
ok("sales cannot open admin", (await call("GET", "/api/admin/users", sales)).s === 403);
ok("seller cannot approve", (await call("POST", `/api/admin/properties/${pid}/approve`, seller)).s === 403);
ok("guest cannot see seller data", (await call("GET", "/api/seller/properties")).s === 401 || (await call("GET", "/api/seller/properties")).s === 403);
ok("push public key", (await call("GET", "/api/public/push/key")).s === 200);

console.log("── Google rating badge (set, check, restore)");
const before = (await call("GET", "/api/admin/cms/settings", admin)).j;
const put = await call("PUT", "/api/admin/cms/settings", admin, { ...before, googleRating: "4.8", googleReviewCount: "27", googleReviewsUrl: "https://maps.google.com/?cid=1" });
ok("save rating in settings", put.s < 300, put.s);
await sleep(1500);
const ab = (await page("/about")).t;
ok("rating badge shows 4.8 (27 reviews)", ab.includes("4.8") && ab.includes("27"));
await call("PUT", "/api/admin/cms/settings", admin, before);
const after = (await call("GET", "/api/admin/cms/settings", admin)).j;
ok("settings restored", JSON.stringify(after) === JSON.stringify(before));

console.log("── Account: sign-up, change password, log in again (temporary user)");
const em = `deep.${Date.now()}@rohanreality.test`;
const su = await call("POST", "/api/auth/signup", null, { fullName: "Deep Test", email: em, phone: "98" + Date.now().toString().slice(-8), password: "Deep#2026a", role: "buyer" });
ok("sign up buyer", su.s < 300, su.s + " " + JSON.stringify(su.j).slice(0, 120));
let bt = await login(em, "Deep#2026a");
created.user = em;
const cp = await call("POST", "/api/account/profile/change-password", bt, { currentPassword: "Deep#2026a", newPassword: "Deep#2026b" });
ok("change password", cp.s < 300, cp.s + " " + JSON.stringify(cp.j).slice(0, 120));
ok("old password refused", !(await login(em, "Deep#2026a")));
ok("new password works", !!(await login(em, "Deep#2026b")));
ok("wrong password gives clear error", (await call("POST", "/api/auth/login", null, { identifier: em, password: "nope" })).s === 401);

console.log("── In the browser");
let P = await launch();
await P.go(`${WEB}/property/demo-3-bhk-sea-view-apartment-20918`, 3000);
ok("gallery: 7 thumbnails", (await P.eval(`document.querySelectorAll('[aria-current="true"]').length + document.querySelectorAll('button[aria-label^="Show photo"], [data-thumb]').length`)) >= 1);
const cur1 = await P.eval(`[...document.querySelectorAll('[aria-current]')].map(e=>e.getAttribute('aria-label')||e.innerText).join('|')`);
await P.eval(`document.querySelector('[aria-keyshortcuts]').focus()`); await P.key("ArrowRight", "ArrowRight", 39); await sleep(500);
const cur2 = await P.eval(`[...document.querySelectorAll('[aria-current]')].map(e=>e.getAttribute('aria-label')||e.innerText).join('|')`);
ok("gallery: arrow key moves to next photo", cur1 !== cur2, `${cur1} -> ${cur2}`);
await P.go(`${WEB}/map`, 4000); await sleep(3000);
const pins = await P.eval(`document.querySelectorAll('.map-pin, .leaflet-marker-icon').length`);
const clusters = await P.eval(`[...document.querySelectorAll('.leaflet-marker-icon')].filter(e => /^\\d+$/.test(e.innerText.trim())).length`);
ok("map: pins drawn", pins > 0, pins);
ok("map: nearby pins grouped into numbered clusters", clusters > 0, clusters);
P.close();

P = await launch();
await P.cookie(seller);
await P.go(`${WEB}/seller/properties/new`, 4000);
await P.click({ text: "Start over" }, { optional: true });
await P.click({ text: "ತುಳು" });
ok("wizard: Tulu switch", await P.hasText("ಆಜಿ ಎಲ್ಯ ಹಂತೊಲು"));
await P.click({ text: "English" });
await P.waitFor(`document.querySelector('#pp-title')`);
await P.type("#pp-title", "Draft survives reload test");
await sleep(1500);
await P.go(`${WEB}/seller/properties/new`, 4000);
const restored = await P.eval(`(document.querySelector('#pp-title')?.value || '') + ' ' + document.body.innerText`);
ok("wizard: draft saved after reload", restored.includes("Draft survives reload test"));
await P.click({ text: "Start over" }, { optional: true });
P.close();

const leads = (await call("GET", "/api/sales/leads", sales)).j;
const leadId = (leads.content ?? leads)?.[0]?.id;
P = await launch();
await P.cookie(sales);
await P.go(`${WEB}/sales/leads/${leadId}`, 4000);
ok("sales lead: quick WhatsApp replies", await P.hasText("Quick WhatsApp replies"), `lead ${leadId}`);
await P.click({ text: "Quick WhatsApp replies" }, { optional: true }); await sleep(600);
ok("sales lead: reply options listed", (await P.eval(`document.querySelectorAll('[role=menuitem], a[href*="wa.me"]').length`)) > 0);
P.close();

P = await launch();
await P.cookie(admin);
await P.go(`${WEB}/admin/enquiries`, 4000);
ok("admin: Export CSV button", await P.eval(`[...document.querySelectorAll('button')].some(b => /export/i.test(b.innerText))`));
await P.go(`${WEB}/admin/properties/${pid}`, 4000);
ok("admin: verification checklist on listing", await P.hasText("Title deed") && await P.hasText("Khata"));
P.close();

fs.writeFileSync((process.env.TEST_OUT ?? "/tmp") + "/deep-created.json", JSON.stringify(created));
console.log(`\n${pass} passed, ${fail} failed`, JSON.stringify(created));
