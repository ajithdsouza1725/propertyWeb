// Round-2 feature checks. Usage: node e2e-r2.mjs <api> <web>
const API = process.argv[2] ?? "http://localhost:8080", WEB = process.argv[3] ?? "http://localhost:3010";
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n} ${x}`); };
const get = async (p, t) => { const r = await fetch(API + p, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); const s = await r.text(); let j; try { j = JSON.parse(s); } catch { j = s; } return { s: r.status, j }; };
const send = async (m, p, t, b) => { const r = await fetch(API + p, { method: m, headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify(b) }); return r.status; };
const admin = (await (await fetch(API + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier: "admin@mangalorehomes.local", password: process.env.ADMIN_PASSWORD }) })).json()).accessToken;
const SLUG = "demo-3-bhk-sea-view-apartment-20918";

const st = await get("/api/public/stats");
ok("stats endpoint", st.s === 200 && st.j.liveListings > 0, JSON.stringify(st.j));
const g = await get("/api/public/localities/kadri/guide");
ok("locality guide endpoint", g.s === 200 && JSON.stringify(g.j).includes("Kadri Park"), JSON.stringify(g.j).slice(0, 120));
ok("unknown locality guide 404", (await get("/api/public/localities/nowhere-xyz/guide")).s === 404);
const pi = await get(`/api/public/properties/${SLUG}/price-insight`);
ok("buyer fair-price endpoint", pi.s === 200 && "verdict" in pi.j, JSON.stringify(pi.j).slice(0, 120));
const ld = await get(`/api/public/properties/${SLUG}/listing-details`);
ok("listing details (facing/age/floor)", ld.j.facing === "West" && ld.j.floorNumber === 5, JSON.stringify(ld.j));
ok("listing details 404 for unknown", (await get("/api/public/properties/nope-xyz/listing-details")).s === 404);
// team: phone must not leak publicly
const before = (await get("/api/admin/cms/team", admin)).j;
await send("PUT", "/api/admin/cms/team", admin, { members: [{ name: "Test Person", role: "Advisor", phone: "9811100099", reraId: "PRM/KA/RERA/TEST" }] });
const pub = await get("/api/public/cms/team");
ok("team public: shows member", JSON.stringify(pub.j).includes("Test Person"));
ok("team public: phone hidden", !JSON.stringify(pub.j).includes("9811100099"));
const about = await (await fetch(WEB + "/about")).text();
ok("about page: Meet the team", /Meet the <em[^>]*>team<\/em>/i.test(about) && about.includes("Test Person") && about.includes("PRM/KA/RERA/TEST"));
await send("PUT", "/api/admin/cms/team", admin, before && typeof before === "object" ? before : {});
// pages
for (const p of ["/", "/locality/kadri", `/property/${SLUG}`, "/map", "/about", "/contact"]) {
  const r = await fetch(WEB + p); const t = await r.text();
  ok(`page ${p}`, r.status === 200, r.status);
  if (p === "/") ok("home: trust numbers band", /RohanReality in numbers/i.test(t));
  if (p === "/locality/kadri") { const og = (t.match(/property="og:image" content="([^"]+)"/) || [])[1]?.replace(/&amp;/g, "&"); const r2 = og ? await fetch(WEB + og.replace(/^https?:\/\/[^/]+/, "")) : null; ok("locality share image", r2?.status === 200 && /image/.test(r2.headers.get("content-type") ?? ""), og); }
  if (p === "/locality/kadri") ok("locality: area guide", /Area guide/i.test(t) && t.includes("Kadri Park"));
  if (p.startsWith("/property/")) { ok("property: facing/age shown", t.includes("West") && /3 years/.test(t)); ok("property: price check line", /similar (homes|properties)/i.test(t)); }
}
console.log(`\n${pass} passed, ${fail} failed`);
