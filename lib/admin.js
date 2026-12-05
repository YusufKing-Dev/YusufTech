// Admin page: password login (ADMIN_PASSWORD env var), signed cookie session, JSON API for editing content.
const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const content = require("./content");
const { sections } = require("./schema");
const glyph = require("./glyphs");
const icon = require("./icons");

const COOKIE = "yt_admin";
const MAX_AGE = 14 * 24 * 60 * 60; // seconds
const enabled = () => !!process.env.ADMIN_PASSWORD;
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const secret = () => process.env.ADMIN_SECRET || sha("yt-admin-session:" + (process.env.ADMIN_PASSWORD || "")).toString("hex");
const sign = (v) => crypto.createHmac("sha256", secret()).update(v).digest("base64url");

function passwordOk(input) {
  return enabled() && crypto.timingSafeEqual(sha(input), sha(process.env.ADMIN_PASSWORD));
}
function issue(req, res) {
  const exp = String(Date.now() + MAX_AGE * 1000), nonce = crypto.randomBytes(8).toString("base64url");
  const body = `${exp}.${nonce}`;
  res.append("Set-Cookie", `${COOKIE}=${body}.${sign(body)}; Max-Age=${MAX_AGE}; Path=/; HttpOnly; SameSite=Strict${req.secure ? "; Secure" : ""}`);
}
function clear(req, res) {
  res.append("Set-Cookie", `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict${req.secure ? "; Secure" : ""}`);
}
function authed(req) {
  if (!enabled()) return false;
  const m = (req.headers.cookie || "").split(";").map((c) => c.trim()).find((c) => c.startsWith(COOKIE + "="));
  if (!m) return false;
  const parts = m.slice(COOKIE.length + 1).split(".");
  if (parts.length !== 3) return false;
  const body = parts[0] + "." + parts[1];
  const a = Buffer.from(sign(body)), b = Buffer.from(parts[2]);
  return a.length === b.length && crypto.timingSafeEqual(a, b) && Number(parts[0]) > Date.now();
}

const router = express.Router();
const json = express.json({ limit: "400kb" });

const noStore = (req, res, next) => { res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" }); next(); };

// Blocks cross-site requests that try to ride on the admin's cookie.
function sameOrigin(req, res, next) {
  const o = req.get("origin");
  if (o) { try { if (new URL(o).host !== req.get("host")) return res.status(403).json({ ok: false, error: "Blocked." }); } catch (e) { return res.status(403).json({ ok: false, error: "Blocked." }); } }
  next();
}
const needAuth = (req, res, next) => (authed(req) ? next() : res.status(401).json({ ok: false, error: "Please sign in again." }));

router.get("/admin", noStore, async (req, res) => {
  const site = await content.getSite();
  const state = !enabled() ? "disabled" : authed(req) ? "app" : "login";
  res.render("admin", { site, icon, glyph, state });
});

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { ok: false, error: "Too many attempts. Try again in a few minutes." } });

router.post("/api/admin/login", noStore, sameOrigin, loginLimiter, json, (req, res) => {
  if (!enabled()) return res.status(503).json({ ok: false, error: "Admin is not set up yet." });
  const pw = req.body && typeof req.body.password === "string" ? req.body.password : "";
  if (!pw || !passwordOk(pw)) return res.status(401).json({ ok: false, error: "That password is not right." });
  issue(req, res);
  res.json({ ok: true });
});

router.post("/api/admin/logout", noStore, sameOrigin, (req, res) => { clear(req, res); res.json({ ok: true }); });

router.get("/api/admin/content", noStore, needAuth, async (req, res) => {
  const c = await content.getContent();
  res.json({ ok: true, ...c, schema: sections, icons: glyph.ids, storage: content.storageMode() });
});

async function guard(res, fn) {
  try { res.json({ ok: true, ...(await fn()) }); }
  catch (err) {
    if (!err.status) console.error("admin error:", err.message);
    res.status(err.status || 500).json({ ok: false, error: err.status ? err.message : "Could not save. Please try again." });
  }
}
router.put("/api/admin/content", noStore, sameOrigin, needAuth, json, (req, res) => guard(res, () => content.saveContent(req.body && req.body.content)));
router.post("/api/admin/reset", noStore, sameOrigin, needAuth, json, (req, res) => guard(res, () => content.resetContent()));

// Body-parser problems (too large, bad JSON) come back as JSON, not an HTML error page.
router.use("/api/admin", (err, req, res, next) => {
  res.status(err.status || 400).json({ ok: false, error: err.type === "entity.too.large" ? "That is too much data to save." : "Invalid request." });
});

module.exports = router;
