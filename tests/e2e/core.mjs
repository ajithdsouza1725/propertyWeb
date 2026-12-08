// End-to-end demo check against the live API (8080) and website (3010).
import fs from "node:fs";
const API = process.env.API_URL ?? "http://localhost:8080", WEB = process.env.WEB_URL ?? "http://localhost:3010";
const PW = "Demo#2026";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name} ${extra}`); };

async function call(method, path, token, body, raw) {
  const h = {};
  if (token) h.Authorization = `Bearer ${token}`;
  if (body && !raw) h["Content-Type"] = "application/json";
  const r = await fetch(API + path, { method, headers: h, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j };
}
async function login(id, pw = PW) { const r = await call("POST", "/api/auth/login", null, { identifier: id, password: pw }); return r.j?.accessToken; }
async function ensure(email, phone, role, name) {
  let t = await login(email);
  if (!t) { const r = await call("POST", "/api/auth/signup", null, { fullName: name, email, phone, password: PW, role }); ok(`signup ${role}`, r.s < 300, r.s + " " + JSON.stringify(r.j).slice(0, 120)); t = await login(email); }
  ok(`login ${role} (${email})`, !!t);
  return t;
}

const admin = await login("admin@mangalorehomes.local", process.env.ADMIN_PASSWORD);
ok("login admin", !!admin);
const seller = await ensure("demo.seller@rohanreality.test", "9811100001", "owner", "Demo Seller");
const buyer = await ensure("demo.buyer@rohanreality.test", "9811100002", "buyer", "Demo Buyer");
let sales = await login("demo.sales@rohanreality.test");
if (!sales) {
  const r = await call("POST", "/api/admin/users", admin, { fullName: "Demo Sales", email: "demo.sales@rohanreality.test", phone: "9811100003", role: "sales", status: "active", isVerified: true, password: PW });
  ok("admin creates sales user", r.s < 300, r.s + " " + JSON.stringify(r.j).slice(0, 150));
  sales = await login("demo.sales@rohanreality.test");
}
ok("login sales", !!sales);

// Public catalog
const types = (await call("GET", "/api/public/property-types")).j;
const locs = (await call("GET", "/api/public/localities")).j;
ok("public types/localities", Array.isArray(types) && types.length > 0 && Array.isArray(locs) && locs.length > 0);
const apt = types.find((t) => /apartment/i.test(t.name)) ?? types[0];
const loc = locs.find((l) => /kadri/i.test(l.name)) ?? locs[0];
const list = await call("GET", "/api/public/properties?purpose=buy");
ok("public search buy", list.s === 200, JSON.stringify(list.j).slice(0, 0));

// Seller lists a property with a photo
const img = fs.readFileSync(fs.readdirSync(decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname)).filter((f) => f.endsWith(".jpg")).map((f) => decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname) + f)[0]);
const fd = new FormData(); fd.append("file", new Blob([img], { type: "image/jpeg" }), "demo.jpg");
const up = await call("POST", "/api/seller/uploads", seller, fd, true);
ok("seller uploads photo", up.s < 300 && up.j.url, up.s + " " + JSON.stringify(up.j).slice(0, 100));
const stamp = Date.now().toString().slice(-5);
const created = await call("POST", "/api/seller/properties", seller, {
  title: `Demo 3 BHK Sea-View Apartment ${stamp}`, purpose: "sell", propertyTypeId: apt.id, localityId: loc.id, price: 9500000,
  description: "Bright corner flat with sea view, covered parking and 24x7 security. Demo listing.", addressLine: "Kadri Hills", city: "Mangalore", pincode: "575002",
  bedrooms: 3, bathrooms: 3, areaSqft: 1650, parkingCount: 1, furnishingStatus: "semi-furnished", possessionStatus: "ready",
});
ok("seller creates listing", created.s < 300 && created.j.id, created.s + " " + JSON.stringify(created.j).slice(0, 200));
const pid = created.j.id;
const addImg = await call("POST", `/api/seller/properties/${pid}/images`, seller, { urls: [up.j.url] });
ok("seller attaches photo", addImg.s < 300, addImg.s + " " + JSON.stringify(addImg.j).slice(0, 120));
const mine = await call("GET", "/api/seller/properties", seller);
ok("seller sees own listing", JSON.stringify(mine.j).includes(`"id":${pid}`));
const stats = await call("GET", "/api/seller/dashboard/stats", seller);
ok("seller dashboard stats", stats.s === 200);

// Admin moderates
const pending = await call("GET", "/api/admin/properties?approvalStatus=pending", admin);
ok("admin sees pending listing", JSON.stringify(pending.j).includes(`"id":${pid}`), pending.s);
const appr = await call("POST", `/api/admin/properties/${pid}/approve`, admin);
ok("admin approves", appr.s < 300, appr.s + " " + JSON.stringify(appr.j).slice(0, 100));
const feat = await call("POST", `/api/admin/properties/${pid}/featured`, admin, { featured: true });
ok("admin features", feat.s < 300, feat.s + " " + JSON.stringify(feat.j).slice(0, 100));
const det = await call("GET", `/api/admin/properties/${pid}`, admin);
const slug = det.j.slug ?? created.j.slug;
const pub = await call("GET", `/api/public/properties/${slug}`);
ok("listing is public after approval", pub.s === 200, slug);
const web = await fetch(`${WEB}/property/${slug}`);
ok("website shows property page", web.status === 200 && (await web.text()).includes("Sea-View"), web.status);
const map = await call("GET", "/api/public/map?purpose=buy");
ok("listing on map", JSON.stringify(map.j).includes(`"id":${pid}`));

// Buyer
const save = await call("POST", `/api/account/saved/${pid}`, buyer);
ok("buyer saves listing", save.s < 300, save.s);
const saved = await call("GET", "/api/account/saved", buyer);
ok("buyer sees saved", JSON.stringify(saved.j).includes(slug));
const ss = await call("POST", "/api/account/saved-searches", buyer, { name: "3 BHK Kadri", query: `purpose=buy&locality=${loc.slug}&bedrooms=3` });
ok("buyer saves search", ss.s < 300, ss.s + " " + JSON.stringify(ss.j).slice(0, 150));
const visit = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
const enq = await call("POST", "/api/public/enquiries", buyer, { propertyId: pid, name: "Demo Buyer", email: "demo.buyer@rohanreality.test", phone: "9811100002", message: "Interested, please share price details.", source: "property_page", visitDate: visit, visitSlot: "evening" });
ok("buyer enquires + books visit", enq.s < 300, enq.s + " " + JSON.stringify(enq.j).slice(0, 150));
const myEnq = await call("GET", "/api/account/enquiries", buyer);
ok("buyer sees enquiry", JSON.stringify(myEnq.j).includes("Sea-View"));
const guest = await call("POST", "/api/public/enquiries", null, { propertySlug: slug, name: "Walk-in Guest", phone: "9811100009", message: "Call me" });
ok("guest enquiry (no login)", guest.s < 300, guest.s);
const contact = await call("POST", "/api/public/contact", null, { name: "Demo Visitor", email: "visitor@rohanreality.test", phone: "9811100010", subject: "General", message: "Please call me about selling my flat." });
ok("contact form", contact.s < 300, contact.s + " " + JSON.stringify(contact.j).slice(0, 120));

// Seller sees enquiry + notification
const notes = await call("GET", "/api/account/notifications", seller);
ok("seller notifications", notes.s === 200, JSON.stringify(notes.j).slice(0, 100));

// Admin assigns lead to sales, sales works it
const all = await call("GET", "/api/admin/enquiries", admin);
const rows = Array.isArray(all.j) ? all.j : all.j.content ?? all.j.items ?? [];
const lead = rows.find((e) => (e.propertyId === pid || e.property?.id === pid) && /Demo Buyer/.test(e.buyerName));
ok("admin sees enquiry", !!lead, all.s);
const me = (await call("GET", "/api/auth/me", seller)).j;
const fwd = await call("POST", `/api/admin/enquiries/${lead?.id}/assign`, admin, { sellerId: me.id ?? me.user?.id });
ok("admin forwards lead to seller", fwd.s < 300, fwd.s + " " + JSON.stringify(fwd.j).slice(0, 120));
const sEnq = await call("GET", "/api/seller/enquiries", seller);
ok("seller sees forwarded enquiry", JSON.stringify(sEnq.j).includes("Demo Buyer"));
const salesUser = (await call("GET", "/api/admin/users?role=sales", admin)).j;
const salesRow = (Array.isArray(salesUser) ? salesUser : salesUser.content ?? []).find((u) => u.email === "demo.sales@rohanreality.test");
const asg = await call("POST", `/api/admin/enquiries/${lead?.id}/assign-sales`, admin, { salesId: salesRow?.id });
ok("admin assigns lead to sales", asg.s < 300, asg.s + " " + JSON.stringify(asg.j).slice(0, 120));
const sl = await call("GET", "/api/sales/leads", sales);
ok("sales sees lead", JSON.stringify(sl.j).includes("Demo Buyer"), sl.s);
const act = await call("POST", `/api/sales/leads/${lead?.id}/activities`, sales, { kind: "CALL", body: "Called buyer, keen on evening visit." });
ok("sales logs call", act.s < 300, act.s + " " + JSON.stringify(act.j).slice(0, 120));
const st = await call("POST", `/api/sales/leads/${lead?.id}/pipeline`, sales, { stage: "VISIT_SCHEDULED", notes: "Visit booked", visitDate: visit, visitSlot: "evening" });
ok("sales moves to visit scheduled", st.s < 300, st.s + " " + JSON.stringify(st.j).slice(0, 120));
const sum = await call("GET", "/api/sales/summary", sales);
ok("sales summary", sum.s === 200);
const hist = await call("GET", `/api/admin/enquiries/${lead?.id}/history`, admin);
ok("admin sees lead history", JSON.stringify(hist.j).includes("Called buyer"));
for (const p of ["/api/admin/dashboard/stats", "/api/admin/sales-team", "/api/admin/weekly-numbers", "/api/admin/enquiries/pipeline-summary", "/api/admin/contact-messages", "/api/admin/sellers", "/api/admin/buyers", "/api/admin/banners", "/api/admin/testimonials", "/api/admin/locations", "/api/admin/seo-pages", "/api/admin/enquiries/export"]) {
  const r = await call("GET", p, admin); ok(`admin GET ${p}`, r.s === 200, r.s);
}
const tr = await call("GET", `/api/public/localities/${loc.slug}/trends`);
ok("locality price trend", tr.s === 200);

// Website pages (anonymous)
for (const p of ["/", "/listings", "/listings?purpose=rent", "/map", "/projects", "/nri", "/about", "/contact", "/login", "/signup", "/forgot-password", `/locality/${loc.slug}`, "/sitemap.xml", "/robots.txt"]) {
  const r = await fetch(WEB + p, { redirect: "manual" }); ok(`page ${p}`, r.status === 200, r.status);
}
console.log(`\n${pass} passed, ${fail} failed. Demo property: ${WEB}/property/${slug} (id ${pid})`);
fs.writeFileSync((process.env.TEST_OUT ?? "/tmp") + "/e2e-last.json", JSON.stringify({ pid, slug, lead: lead?.id }));
