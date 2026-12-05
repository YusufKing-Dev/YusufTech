// Loads the site content: defaults from data/site.js, overridden by whatever was saved in the admin page.
// Storage: Upstash Redis / Vercel KV over REST when configured (needed on Vercel), otherwise a local JSON file.
const fs = require("fs");
const path = require("path");
const defaults = require("../data/site");
const { sanitize } = require("./schema");

const OWN_DOMAIN_DEMOS = true; // false = link straight to github.io
const GH_USER = "yusufking-dev";
const FILE = path.join(__dirname, "..", "data", "content.json");
const KEY = "yusuftech:content:v1";
const KV_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/$/, "");
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const TTL = 10 * 1000;

const mode = () => (KV_URL && KV_TOKEN ? "kv" : process.env.VERCEL ? "none" : "file");

async function kv(cmd) {
  const r = await fetch(KV_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${KV_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    signal: AbortSignal.timeout(5000)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`KV ${r.status} ${j.error || ""}`);
  return j.result;
}

async function readStored() {
  const m = mode();
  if (m === "kv") { const raw = await kv(["GET", KEY]); return raw ? JSON.parse(raw) : null; }
  if (m === "file") { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return null; } }
  return null;
}
async function writeStored(rec) {
  const m = mode();
  if (m === "kv") return kv(["SET", KEY, JSON.stringify(rec)]);
  if (m === "file") return fs.writeFileSync(FILE, JSON.stringify(rec, null, 2));
  const err = new Error("Saving needs a database. Add Upstash Redis (Vercel > Storage) to this project, then redeploy.");
  err.status = 503; throw err;
}
async function deleteStored() {
  const m = mode();
  if (m === "kv") return kv(["DEL", KEY]);
  if (m === "file") { try { fs.unlinkSync(FILE); } catch (e) {} return; }
  const err = new Error("Nothing to reset: no database is connected."); err.status = 503; throw err;
}

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function merge(base, over) {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out = { ...base };
  Object.keys(over).forEach((k) => { out[k] = merge(base[k], over[k]); });
  return out;
}
const clone = (o) => JSON.parse(JSON.stringify(o));

let cache = null; // { at, doc, updatedAt, site }

async function load(force) {
  if (!force && cache && Date.now() - cache.at < TTL) return cache;
  try {
    const rec = await readStored();
    const doc = rec && rec.content ? merge(clone(defaults), rec.content) : clone(defaults);
    cache = { at: Date.now(), doc, updatedAt: (rec && rec.updatedAt) || null, site: null };
  } catch (err) {
    console.error("content load failed, using last known content:", err.message);
    if (!cache) cache = { at: Date.now(), doc: clone(defaults), updatedAt: null, site: null };
    else cache.at = Date.now() - TTL + 3000; // retry in a few seconds
  }
  return cache;
}

// Adds the fields the templates need (project links, preview images, gradients).
function derive(doc) {
  const site = clone(doc);
  const all = site.projects.map((p) => {
    const gh = `https://${GH_USER}.github.io/${p.slug}/`;
    const url = p.external ? p.link : OWN_DOMAIN_DEMOS ? `/demos/${p.slug.toLowerCase()}/` : gh;
    return {
      ...p, url, grad: [p.g1 || "#1d2027", p.g2 || "#3a3f4a"],
      shot: p.shot || `https://image.thum.io/get/width/700/crop/900/noanimate/${p.external ? p.link : gh}`,
      stack: p.stack || (p.external ? "Live website" : "HTML · CSS · JS")
    };
  });
  site.allProjects = all;
  site.projects = all.filter((p) => !p.hidden);
  site.workSub = (site.text.workSub || "").replace(/\{count\}/g, String(site.projects.length));
  return site;
}

async function getSite() {
  const c = await load();
  if (!c.site) c.site = derive(c.doc);
  return c.site;
}
async function getContent() { const c = await load(); return { content: c.doc, updatedAt: c.updatedAt }; }

async function saveContent(input) {
  const cur = (await load(true)).doc;
  const clean = sanitize(input, cur);
  const rec = { v: 1, updatedAt: new Date().toISOString(), content: clean };
  await writeStored(rec);
  cache = null;
  return { content: (await load(true)).doc, updatedAt: rec.updatedAt };
}
async function resetContent() { await deleteStored(); cache = null; return { content: (await load(true)).doc, updatedAt: null }; }

module.exports = { getSite, getContent, saveContent, resetContent, storageMode: mode, defaults };
