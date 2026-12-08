// Tests for the Dec 2026 improvements: photo shrinking, price-drop alerts, featured period,
// error monitoring. Puts every change back. Needs ADMIN_PASSWORD; uses demo buyer/seller.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const API = process.env.API_URL ?? "http://localhost:8080";
const WEB = process.env.WEB_URL ?? "http://localhost:3010";
const PW = process.env.DEMO_PASSWORD ?? "Demo#2026";
let pass = 0, fail = 0;
const ok = (name, cond, info = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name} ${cond ? "" : info}`); };
async function call(method, p, token, body, raw) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !raw) headers["Content-Type"] = "application/json";
  const r = await fetch(API + p, { method, headers, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch {}
  return { s: r.status, j, t };
}
const login = async (id, pw = PW) => (await call("POST", "/api/auth/login", null, { identifier: id, password: pw })).j?.accessToken;
const admin = await login(process.env.ADMIN_EMAIL ?? "admin@mangalorehomes.local", process.env.ADMIN_PASSWORD);
const buyer = await login("demo.buyer@rohanreality.test");
const seller = await login("demo.seller@rohanreality.test");
ok("logins", admin && buyer && seller);

// ── 1. Photo shrinking ───────────────────────────────────────────────
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-img-"));
  const srcDir = decodeURIComponent(new URL("../../propertyweb/public/projects/", import.meta.url).pathname);
  const src = srcDir + fs.readdirSync(srcDir).find((f) => f.endsWith(".jpg"));
  const big = path.join(dir, "big.jpg");
  execFileSync("sips", ["-z", "3000", "4000", src, "--out", big], { stdio: "ignore" });
  const fd = new FormData();
  fd.append("file", new Blob([fs.readFileSync(big)], { type: "image/jpeg" }), "big.jpg");
  const up = await call("POST", "/api/seller/uploads", seller, fd, true);
  ok("upload big photo", up.s === 200, up.s + up.t.slice(0, 100));
  if (up.j?.url) {
    const stored = path.join(os.homedir(), ".mangalorehomes/uploads", path.basename(up.j.url));
    const dims = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", stored]).toString();
    const w = +/pixelWidth: (\d+)/.exec(dims)[1], h = +/pixelHeight: (\d+)/.exec(dims)[1];
    ok("stored photo downscaled to 2000px", w === 2000 && h === 1500, `${w}x${h}`);
    ok("stored photo smaller than upload", fs.statSync(stored).size < fs.statSync(big).size);
    fs.renameSync(stored, path.join(os.homedir(), ".Trash", path.basename(stored)));
  }
}

// ── 2. Price-drop alerts ─────────────────────────────────────────────
{
  const list = await call("GET", "/api/admin/properties?size=100", admin);
  const rows = list.j?.content ?? list.j ?? [];
  const p = rows.find((r) => r.approvalStatus === "approved" && r.listingStatus === "active" && r.price > 100000);
  ok("found a live listing", !!p);
  if (p) {
    await call("POST", "/api/admin/jobs/listing-alerts", admin); // settle any pending state
    const wasSaved = (await call("POST", `/api/account/saved/${p.id}`, buyer)).s;
    const notesBefore = (await call("GET", "/api/account/notifications?size=50", buyer)).j?.totalElements ?? 0;
    const lower = Math.round(p.price * 0.9);
    ok("admin lowers price", (await call("PUT", `/api/admin/properties/${p.id}`, admin, { price: lower })).s < 300);
    const run = await call("POST", "/api/admin/jobs/listing-alerts", admin);
    ok("alerts job reports an alert", run.j?.priceDropAlerts >= 1, JSON.stringify(run.j));
    const notes = (await call("GET", "/api/account/notifications?size=50", buyer)).j;
    ok("buyer got price-drop notification",
      (notes?.totalElements ?? 0) > notesBefore && notes.content.some((n) => n.title === "Price dropped"), JSON.stringify(notes?.content?.[0]));
    // Put it back: raising the price alerts nobody.
    await call("PUT", `/api/admin/properties/${p.id}`, admin, { price: p.price });
    const run2 = await call("POST", "/api/admin/jobs/listing-alerts", admin);
    ok("price going back up sends no alert", run2.j?.priceDropAlerts === 0, JSON.stringify(run2.j));
    await call("DELETE", `/api/account/saved/${p.id}`, buyer);
    ok("(cleanup) unsaved", wasSaved < 300);
  }
}

// ── 3. Featured for a set period ─────────────────────────────────────
{
  const list = await call("GET", "/api/admin/properties?size=100", admin);
  const rows = list.j?.content ?? list.j ?? [];
  const p = rows.find((r) => !r.isFeatured && r.approvalStatus === "approved");
  if (p) {
    const f = await call("POST", `/api/admin/properties/${p.id}/featured?days=7`, admin);
    const days = f.j?.featuredUntil ? (new Date(f.j.featuredUntil) - Date.now()) / 864e5 : 0;
    ok("feature for 7 days", f.j?.isFeatured === true && days > 6.9 && days < 7.1, JSON.stringify(f.j));
    const bad = await call("POST", `/api/admin/properties/${p.id}/featured?days=999`, admin);
    ok("rejects 999 days", bad.s === 400, bad.s);
    const off = await call("POST", `/api/admin/properties/${p.id}/featured`, admin);
    ok("toggle off clears end date", off.j?.isFeatured === false && off.j?.featuredUntil == null, JSON.stringify(off.j));
  }
}

// ── 4. Error monitoring ──────────────────────────────────────────────
{
  const msg = "E2E test error " + Date.now();
  const r1 = await fetch(WEB + "/api/backend/api/public/client-errors", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: msg, stack: "Error: x\n    at test (http://localhost:3010/x.js:1:1)", url: "/e2e" }),
  });
  ok("browser error accepted via site proxy", r1.status === 204, r1.status);
  await call("POST", "/api/public/client-errors", null, { message: msg, stack: "Error: x\n    at test (http://localhost:3010/x.js:9:9)", url: "/e2e" });
  const list = await call("GET", "/api/admin/error-reports", admin);
  const row = list.j?.items?.find((e) => e.message === msg);
  ok("admin sees it, grouped (count 2)", row?.count === 2, JSON.stringify(row));
  ok("non-admin cannot read errors", (await call("GET", "/api/admin/error-reports", buyer)).s === 403);
  if (row) ok("mark fixed", (await call("DELETE", `/api/admin/error-reports/${row.id}`, admin)).j?.deleted === 1);
  const page = await fetch(WEB + "/admin/errors", { redirect: "manual" });
  ok("admin Site errors page responds", page.status < 500, page.status);
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
