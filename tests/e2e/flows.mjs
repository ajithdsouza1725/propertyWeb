// Click-through tests in a real (headless) Chrome against the live site.
import { launch, sleep } from "./ui.mjs";
import fs from "node:fs";
const W = process.argv[2] ?? "http://localhost:3010", API = process.argv[3] ?? "http://localhost:8080";
const only = process.argv[4];
const SHOTS = (process.env.TEST_OUT ?? "/tmp") + "/ui-";
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n} ${x}`); };
const login = async (i, p) => (await (await fetch(API + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier: i, password: p }) })).json()).accessToken;
const api = async (path, token, opt = {}) => { const r = await fetch(API + path, { ...opt, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(opt.headers ?? {}) } }); const t = await r.text(); try { return JSON.parse(t); } catch { return t; } };
const SLUG = "demo-3-bhk-sea-view-apartment-20918";
const run = async (name, fn, opts) => {
  if (only && !name.includes(only)) return;
  const P = await launch(opts);
  try { await fn(P); } catch (e) { ok(name + " (crashed)", false, String(e.message).slice(0, 200)); await P.shot(SHOTS + name.replace(/\W+/g, "_") + "-crash.jpg").catch(() => {}); }
  const errs = P.errors.filter((e) => !/favicon|ERR_ABORTED|net::ERR|Failed to load resource|google|facebook|Download the React DevTools/i.test(e));
  ok(name + ": no page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
  P.close();
};

await run("guest enquiry with site visit", async (P) => {
  await P.go(`${W}/property/${SLUG}`);
  await P.type('input[placeholder="Your name *"]', "UI Test Guest");
  await P.type('input[placeholder="Phone number *"]', "9811100077");
  await P.click({ text: "Book a free site visit", tag: "label" });
  await P.waitFor(`document.querySelector('[aria-label="Visit date"]')`);
  const d = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  await P.eval(`(() => { const s = document.querySelector('[aria-label="Visit date"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(s, '${d}'); s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); })()`);
  await sleep(300);
  await P.click({ text: "Request site visit" });
  await P.waitText("Send another enquiry", 20000);
  ok("guest enquiry with site visit: confirmation shown", true);
  await P.shot(SHOTS + "enquiry.jpg");
});

await run("WhatsApp OTP login", async (P) => {
  await P.go(`${W}/login`);
  await P.click({ text: "Login with WhatsApp OTP" });
  await P.type("#otp-phone", "9811100002");
  await P.key("Enter", "Enter", 13);
  await P.waitText("Dev code:", 20000);
  const code = await P.eval(`(() => { const t = document.body.innerText.match(/Dev code:\\s*(\\d{6})/); return t && t[1]; })()`);
  ok("OTP: code shown in demo mode", /^\d{6}$/.test(code ?? ""), code);
  await P.type("#otp-code", code);
  await P.key("Enter", "Enter", 13);
  await P.waitFor(`!location.pathname.startsWith('/login')`, 20000);
  const me = await P.eval(`fetch('/api/auth/me').then(r => r.ok ? r.json() : null)`);
  ok("OTP: signed in as buyer", JSON.stringify(me ?? {}).includes("buyer"), JSON.stringify(me ?? {}).slice(0, 120));
  // Save the demo listing from the property page while signed in.
  await P.go(`${W}/property/${SLUG}`);
  const chk = () => P.eval(`fetch('/api/backend/api/account/saved/check?propertyId=92').then(r=>r.json()).then(j=>j.saved)`);
  const before = await chk();
  await P.click({ text: before ? "Saved" : "Save", tag: "button" });
  await sleep(2000);
  const after = await chk();
  ok("buyer: Save/heart toggles saved list", before !== after, `${before} -> ${after}`);
  if (after) { await P.click({ text: "Saved", tag: "button" }); await sleep(1500); }
});

await run("seller 6-step wizard", async (P) => {
  const token = await login("demo.seller@rohanreality.test", "Demo#2026");
  await P.cookie(token);
  await P.go(`${W}/seller/properties/new`, 4000);
  await P.click({ text: "Start over" }, { optional: true });
  // Language switch
  await P.click({ text: "ಕನ್ನಡ" });
  const kn = await P.eval(`document.querySelector('h2,h1') && [...document.querySelectorAll('h1,h2,h3')].map(h=>h.innerText).join(' ')`);
  ok("wizard: Kannada switch changes text", /[ಀ-೿]/.test(kn ?? ""), (kn ?? "").slice(0, 60));
  await P.click({ text: "English" });
  // Step 1
  await P.waitFor(`document.querySelector('input[name="propertyTypeSlug"][value="residential"]')`);
  await P.eval(`document.querySelector('input[name="purpose"][value="sell"]').click()`);
  await P.eval(`document.querySelector('input[name="propertyTypeSlug"][value="residential"]').click()`);
  await sleep(300);
  await P.type("#pp-title", "UI Test 2 BHK near Bejai Church");
  await P.click({ text: "Next" });
  // Step 2
  await P.waitFor(`document.querySelector('#pp-localitySlug')`);
  await P.click("#pp-localitySlug");
  await P.click({ text: "Bejai", tag: "[role=option]" });
  await P.click({ text: "Next" });
  // Step 3
  await P.waitFor(`document.querySelector('#pp-bedrooms')`);
  await P.type("#pp-bedrooms", "2");
  await P.type("#pp-bathrooms", "2");
  await P.type("#pp-areaSqft", "1150");
  await P.click({ text: "Next" });
  // Step 4
  await P.waitFor(`document.querySelector('#pp-price')`);
  await P.type("#pp-price", "6200000");
  const preview = await P.hasText("62");
  ok("wizard: price preview", preview);
  await P.click({ text: "Next" });
  // Step 5: photo + video
  await P.waitFor(`document.querySelector('input[type=file]')`);
  const img = fs.readdirSync(decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname)).find((f) => f.endsWith(".jpg"));
  await P.upload('input[type=file]', [decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname) + img]);
  await P.waitFor(`document.querySelectorAll('img[src*="/uploads/"]').length > 0`, 20000);
  ok("wizard: photo uploaded and previewed", true);
  await P.type("#pp-videoUrl", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await P.click({ text: "Next" });
  // Step 6: review + submit
  await P.waitText("Submit for approval");
  ok("wizard: review shows title", await P.hasText("UI Test 2 BHK near Bejai Church"));
  await P.shot(SHOTS + "wizard-review.jpg");
  await P.click({ text: "Submit for approval" });
  await P.waitFor(`location.pathname === '/seller/properties'`, 30000);
  const list = await api("/api/seller/properties?q=UI%20Test", token);
  const row = (list.content ?? list).find?.((p) => /UI Test 2 BHK/.test(p.title));
  ok("wizard: listing created as pending with code", !!row && /pending/i.test(row.approvalStatus ?? row.status ?? "") && /^RR-/.test(row.listingCode ?? ""), JSON.stringify(row ?? {}).slice(0, 160));
  fs.writeFileSync((process.env.TEST_OUT ?? "/tmp") + "/ui-created.json", JSON.stringify({ id: row?.id }));
});

await run("admin approve + verify via UI", async (P) => {
  const { id } = JSON.parse(fs.readFileSync((process.env.TEST_OUT ?? "/tmp") + "/ui-created.json", "utf8"));
  const token = await login("admin@mangalorehomes.local", process.env.ADMIN_PASSWORD);
  await P.cookie(token);
  await P.go(`${W}/admin/properties/${id}`, 4000);
  await P.click({ text: "Approve listing", tag: "button" }); await P.click({ text: "Yes, approve", tag: "button" });
  await sleep(2000);
  let d = await api(`/api/admin/properties/${id}`, token);
  ok("admin: approve button works", /approved/i.test(d.approvalStatus ?? ""), d.approvalStatus);
  await P.go(`${W}/admin/properties/${id}`, 4000);
  for (const t of ["Title deed", "Khata", "Encumbrance certificate"]) await P.click({ text: t, tag: "label" });
  await P.click({ text: "Mark verified" });
  await sleep(2000);
  d = await api(`/api/admin/properties/${id}`, token);
  ok("admin: verification checklist saves", !!d.verifiedAt, JSON.stringify(d.verificationDocs ?? {}).slice(0, 120));
  const pub = await fetch(`${W}/property/${d.slug}`).then((r) => r.text());
  ok("public: new listing live with badge + video", /Verified by RohanReality/i.test(pub) && pub.includes("youtube-nocookie.com/embed/dQw4w9WgXcQ"));
});

await run("admin fees edit shows on /fees", async (P) => {
  const token = await login("admin@mangalorehomes.local", process.env.ADMIN_PASSWORD);
  const before = await api("/api/admin/cms/fees", token);
  await P.cookie(token);
  await P.go(`${W}/admin/fees`, 4000);
  await P.waitFor(`document.querySelectorAll('input').length > 4`);
  await P.eval(`(() => { const i = [...document.querySelectorAll('input')].find(x => x.value.includes('1% of the final sale price')); i.focus(); i.select(); })()`);
  await P.send("Input.insertText", { text: "0.9% of the final sale price (UI test)" });
  await sleep(500);
  await P.click({ text: "Save fees", tag: "button" });
  await P.waitText("Saved.", 15000);
  const saved = await api("/api/public/cms/fees", token);
  ok("fees: saved through admin UI", JSON.stringify(saved).includes("0.9% of the final sale price (UI test)"));
  await sleep(1000);
  const page = await fetch(`${W}/fees`).then((r) => r.text());
  ok("fees: public page shows admin value", page.includes("0.9% of the final sale price (UI test)") || page.includes("0.9% of the final sale price"), "(may lag up to 60 s in production)");
  await api("/api/admin/cms/fees", token, { method: "PUT", body: JSON.stringify(before && Object.keys(before).length ? before : {}) });
});

await run("phone: menu, filters, contact bar", async (P) => {
  await P.go(`${W}/listings`, 4000);
  await P.click({ text: "Refine" }, { optional: true }) || await P.click({ text: "Filters" }, { optional: true });
  await sleep(800);
  ok("phone: filter panel opens", await P.eval(`!!document.querySelector('[role=dialog]')`));
  await P.key("Escape", "Escape", 27);
  await P.go(`${W}/property/${SLUG}`, 4000);
  ok("phone: enquire bar visible", await P.hasText("Enquire"));
  await P.shot(SHOTS + "phone-property.jpg");
}, { width: 390, height: 844, mobile: true });

console.log(`\n${pass} passed, ${fail} failed`);
