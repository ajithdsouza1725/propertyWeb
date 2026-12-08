// Checks for the 17 new features. Usage: node e2e-new.mjs <apiBase> <webBase>
const API = process.argv[2] ?? "http://localhost:8080", WEB = process.argv[3] ?? "http://localhost:3010";
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n} ${x}`); };
async function call(method, path, token, body) {
  const h = {}; if (token) h.Authorization = `Bearer ${token}`; if (body) h["Content-Type"] = "application/json";
  const r = await fetch(API + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j };
}
const login = async (i, p) => (await call("POST", "/api/auth/login", null, { identifier: i, password: p })).j?.accessToken;
const admin = await login("admin@mangalorehomes.local", process.env.ADMIN_PASSWORD);
const seller = await login("demo.seller@rohanreality.test", "Demo#2026");
const buyer = await login("demo.buyer@rohanreality.test", "Demo#2026");

// 5 listing code, 3 verification, 4 available from, 10 media
const sp = await call("GET", "/api/seller/properties/92", seller);
ok("5 listing code on seller detail", /^RR-\d{4}-\d{4}$/.test(sp.j.listingCode ?? ""), sp.j.listingCode);
const ver = await call("POST", "/api/admin/properties/92/verification", admin, { verified: true, notes: "test", docs: { title_deed: true, khata: true, encumbrance_certificate: true, tax_receipts: true, building_approval: true, site_visit_done: true } });
ok("3 admin verifies listing", ver.s < 300, ver.s + " " + JSON.stringify(ver.j).slice(0, 120));
const slug = sp.j.slug;
const pub = await call("GET", `/api/public/properties/${slug}`);
ok("3 public shows verifiedAt", !!pub.j.verifiedAt, pub.j.verifiedAt);
ok("3 notes not public", !JSON.stringify(pub.j).includes('"verificationNotes"'));
ok("5 public listingCode", !!pub.j.listingCode);
const q = await call("GET", `/api/public/properties?q=${encodeURIComponent(pub.j.listingCode)}`);
ok("5 search by code", JSON.stringify(q.j).includes(slug));
const bad = await call("PUT", "/api/seller/properties/92", seller, { ...sp.j, videoUrl: "https://evil.example.com/x" });
ok("10 rejects non-YouTube video", bad.s === 400, bad.s + " " + JSON.stringify(bad.j).slice(0, 100));
// 11 price insight
const pi = await call("GET", "/api/seller/properties/92/price-insight", seller);
ok("11 price insight", pi.s === 200 && "verdict" in pi.j, JSON.stringify(pi.j).slice(0, 160));
const pi2 = await call("GET", "/api/seller/properties/92/price-insight", buyer);
ok("11 price insight owner-only", pi2.s >= 400, pi2.s);
// 1 OTP
const otp = await call("POST", "/api/auth/otp/request", null, { phone: "9811100002" });
ok("1 OTP request answers", [200, 503].includes(otp.s), otp.s + " " + JSON.stringify(otp.j).slice(0, 120));
// 12 push key
const pk = await call("GET", "/api/public/push/key");
ok("12 push public key", pk.s === 200 && (pk.j.publicKey ?? "").length > 40, pk.s);
// 14 test email + status
const st = await call("GET", "/api/admin/messaging/status", admin);
ok("14 messaging status", st.s === 200, JSON.stringify(st.j).slice(0, 160));
const te = await call("POST", "/api/admin/mail/test", admin, {});
ok("14 test email gives clear answer", (te.s < 500 || (te.s === 503 && /turned off/i.test(te.j?.message ?? ""))) && JSON.stringify(te.j).length > 5, te.s + " " + JSON.stringify(te.j).slice(0, 140));
// 17 follow-ups job
const fj = await call("POST", "/api/admin/jobs/followups", admin);
ok("17 follow-up job runs", fj.s < 300, fj.s + " " + JSON.stringify(fj.j).slice(0, 140));
// pages: 9, 13, 2
for (const p of ["/fees", "/guides", "/builders", "/projects", `/property/${slug}`, "/listings", "/"]) {
  const r = await fetch(WEB + p, { redirect: "manual" }); const t = await r.text();
  ok(`page ${p}`, r.status === 200, r.status);
  if (p === "/") ok("6 organization JSON-LD", /RealEstateAgent|"Organization"/.test(t));
  if (p === "/") ok("8 skip link", /skip to (main )?content/i.test(t));
  if (p.startsWith("/property/")) { ok("6 breadcrumb JSON-LD on property", t.includes("BreadcrumbList")); ok("3 verified badge on page", /Verified by RohanReality/i.test(t)); ok("5 code on page", t.includes(pub.j.listingCode)); }
}
const guides = await (await fetch(WEB + "/guides")).text();
const g1 = guides.match(/href="(\/guides\/[^"]+)"/)?.[1];
ok("13 guide article opens", g1 && (await fetch(WEB + g1)).status === 200, g1);
const bl = await (await fetch(WEB + "/builders")).text();
const b1 = bl.match(/href="(\/builders\/[^"]+)"/)?.[1];
ok("13 builder page opens", b1 && (await fetch(WEB + b1)).status === 200, b1);
console.log(`\n${pass} passed, ${fail} failed`);
