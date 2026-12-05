// One schema drives both the admin form (sent to the browser) and server-side validation.
// Field `key`s are dot paths into the content object, e.g. "hero.status".
const glyph = require("./glyphs");
const iconIds = require("./icons").ids;

const SOCIAL_IDS = iconIds;
const ICONS = glyph.ids;

const text = (key, label, o = {}) => ({ type: "text", key, label, max: 160, ...o });
const long = (key, label, o = {}) => ({ type: "longtext", key, label, max: 1200, rows: 4, ...o });
const url = (key, label, o = {}) => ({ type: "url", key, label, max: 500, ...o });
const image = (key, label, o = {}) => ({ type: "image", key, label, max: 500, ...o });
const lines = (key, label, o = {}) => ({ type: "lines", key, label, maxItems: 30, max: 160, ...o });
const paras = (key, label, o = {}) => ({ type: "paras", key, label, maxItems: 10, max: 1200, ...o });

const sections = [
  {
    id: "general", title: "Brand & SEO", hint: "Name, logo and what search engines and link previews show.",
    fields: [
      text("brand", "Brand name", { required: true, max: 60 }),
      image("logo", "Logo image URL", { required: true }),
      image("photo", "Your photo URL", { required: true }),
      url("url", "Website address", { required: true, web: true, hint: "Full address, e.g. https://www.hireyusuftech.online (no slash at the end)." }),
      text("title", "Browser tab / Google title", { required: true, max: 120 }),
      long("description", "Google description", { required: true, max: 400, rows: 4 }),
      text("ogTitle", "Link preview title", { max: 120, hint: "Shown when the link is shared on WhatsApp, X, LinkedIn." }),
      long("ogDescription", "Link preview description", { max: 300, rows: 3 }),
      image("ogImage", "Link preview image URL", { required: true })
    ]
  },
  {
    id: "hero", title: "Home top", hint: "The first screen visitors see.",
    fields: [
      text("hero.status", "Status line", { max: 60, hint: "The small line with the green dot." }),
      text("hero.titleBefore", "Headline: start", { required: true, max: 100 }),
      lines("hero.words", "Headline: rotating words", { required: true, maxItems: 12, max: 24, noComma: true, hint: "One per line. They swap every couple of seconds." }),
      text("hero.titleAfter", "Headline: end", { max: 100 }),
      long("hero.lead", "Intro paragraph", { max: 500, rows: 4 }),
      text("hero.primaryButton", "Main button text", { max: 40 }),
      text("hero.secondaryButton", "Second button text", { max: 60 }),
      text("hero.mockUrl", "Fake browser address in the picture", { max: 60 }),
      lines("hero.floats", "Three floating badges", { maxItems: 3, max: 24, hint: "Up to three short badges next to the picture." }),
      { type: "tuples", key: "stats", label: "Numbers band", labels: ["Number", "Label"], types: ["text", "text"], max: [20, 40], titleIndex: 1, maxItems: 5, addLabel: "Add number", hint: "A \"Live websites\" count is added automatically at the end." },
      text("text.liveSitesLabel", "Label for the automatic live-sites count", { max: 40 })
    ]
  },
  {
    id: "about", title: "About", hint: "Your photo and short story.",
    fields: [
      text("text.aboutTitle", "Heading", { max: 80 }),
      paras("about", "About paragraphs", { required: true })
    ]
  },
  {
    id: "services", title: "Who I build for", hint: "The coloured cards. Six cards fill the layout best.",
    fields: [
      text("text.servicesTitle", "Heading", { max: 80 }),
      text("text.servicesSub", "Sub-heading", { max: 200 }),
      { type: "tuples", key: "services", label: "Cards", labels: ["Title", "Description", "Icon"], types: ["text", "longtext", "icon"], max: [80, 400, 20], titleIndex: 0, maxItems: 12, addLabel: "Add card" }
    ]
  },
  {
    id: "marketing", title: "Digital marketing", hint: "The purple marketing section (SEO and ads).",
    fields: [
      text("marketing.kicker", "Small label", { max: 40 }),
      text("marketing.title", "Heading", { max: 120 }),
      paras("marketing.intro", "Intro paragraphs"),
      text("marketing.servicesTitle", "Services heading", { max: 80 }),
      {
        type: "list", key: "marketing.services", label: "Marketing services", titleKey: "name", maxItems: 4, addLabel: "Add service",
        fields: [
          text("n", "Number badge", { max: 4 }),
          text("name", "Name", { required: true, max: 80 }),
          text("tag", "One-line summary", { max: 160 }),
          long("desc", "Description", { max: 600, rows: 4 }),
          lines("items", "What's included", { hint: "One per line." })
        ]
      },
      text("marketing.whyTitle", "\"Why us\" heading", { max: 80 }),
      lines("marketing.why", "\"Why us\" points"),
      text("marketing.processTitle", "Process heading", { max: 80 }),
      { type: "tuples", key: "marketing.process", label: "Process steps", labels: ["Step", "Description"], types: ["text", "longtext"], max: [60, 300], titleIndex: 0, maxItems: 6, addLabel: "Add step" },
      text("marketing.ctaTitle", "Closing box heading", { max: 120 }),
      paras("marketing.ctaText", "Closing box text"),
      text("marketing.ctaButton", "Closing box button", { max: 60 }),
      text("marketing.ctaSite", "Website shown in the box", { max: 80 }),
      text("marketing.tagline", "Tagline", { max: 80 })
    ]
  },
  {
    id: "work", title: "Projects", hint: "Your featured work. Add, hide and reorder projects here.",
    fields: [
      text("text.workTitle", "Heading", { max: 80 }),
      text("text.workSub", "Sub-heading", { max: 200, hint: "Write {count} to insert the number of projects automatically." }),
      lines("categories", "Filter categories", { required: true, maxItems: 12, max: 60, hint: "One per line. Each project picks one of these." }),
      {
        type: "list", key: "projects", label: "Projects", titleKey: "name", maxItems: 60, addLabel: "Add project", badgeKey: "hidden", badgeText: "Hidden",
        fields: [
          text("name", "Project name", { required: true, max: 80 }),
          { type: "select", key: "cat", label: "Category", optionsFrom: "categories", required: true },
          text("city", "Location", { max: 60 }),
          long("desc", "Short description", { max: 300, rows: 3 }),
          { type: "bool", key: "external", label: "This is a live website on its own domain", hint: "Off = a demo hosted on your GitHub Pages and shown under /demos/." },
          url("link", "Website address", { web: true, showIf: { key: "external", value: true }, hint: "Full address starting with https://" }),
          text("slug", "GitHub Pages repo name", { max: 80, pattern: "^[A-Za-z0-9._-]+$", showIf: { key: "external", value: false }, hint: "The repo name under YusufKing-dev, e.g. Cafekurukuru." }),
          text("ini", "Letters on the card", { max: 3, hint: "1 to 3 letters." }),
          { type: "color", key: "g1", label: "Card colour 1" },
          { type: "color", key: "g2", label: "Card colour 2" },
          image("shot", "Preview image URL", { hint: "Leave empty to take a screenshot of the site automatically." }),
          text("stack", "Small label", { max: 60 }),
          { type: "bool", key: "hidden", label: "Hide from the website" }
        ]
      }
    ]
  },
  {
    id: "pricing", title: "Process & packages", hint: "How you work and what you offer.",
    fields: [
      text("text.howTitle", "Process heading", { max: 80 }),
      { type: "tuples", key: "process", label: "Process steps", labels: ["Step", "Description"], types: ["text", "longtext"], max: [60, 300], titleIndex: 0, maxItems: 6, addLabel: "Add step" },
      text("text.packagesTitle", "Packages heading", { max: 80 }),
      text("text.packagesSub", "Packages sub-heading", { max: 200 }),
      text("text.quoteButton", "Package button text", { max: 40 }),
      text("text.noPriceLabel", "Text shown when a package has no price", { max: 40 }),
      {
        type: "list", key: "packages", label: "Packages", titleKey: "name", maxItems: 6, addLabel: "Add package", badgeKey: "featured", badgeText: "Highlighted",
        fields: [
          text("name", "Package name", { required: true, max: 60 }),
          text("price", "Price", { max: 40, hint: "Leave empty to show the \"no price\" text." }),
          text("note", "Short note", { max: 200 }),
          { type: "bool", key: "featured", label: "Highlight this package" },
          lines("items", "What's included", { hint: "One per line." })
        ]
      }
    ]
  },
  {
    id: "skills", title: "Skills & why me", hint: "Skills, strengths and the scrolling industries band.",
    fields: [
      text("text.skillsTitle", "Skills heading", { max: 80 }),
      { type: "tuples", key: "skills", label: "Skill groups", labels: ["Group", "Skills"], types: ["text", "lines"], max: [40, 80], titleIndex: 0, maxItems: 8, addLabel: "Add group" },
      text("text.whyTitle", "\"Why work with me\" heading", { max: 80 }),
      { type: "tuples", key: "why", label: "Reasons", labels: ["Title", "Description", "Icon"], types: ["text", "longtext", "icon"], max: [80, 300, 20], titleIndex: 0, maxItems: 9, addLabel: "Add reason" },
      lines("industries", "Scrolling band words", { hint: "Shown in the moving yellow band, followed by your project names." })
    ]
  },
  {
    id: "proof", title: "Reviews & FAQ", hint: "Client quotes appear automatically once you add one.",
    fields: [
      text("text.proofTitle", "Reviews heading", { max: 80 }),
      {
        type: "list", key: "testimonials", label: "Client reviews", titleKey: "name", maxItems: 12, addLabel: "Add review",
        fields: [
          long("quote", "Quote", { required: true, max: 500, rows: 4 }),
          text("name", "Client name", { required: true, max: 80 }),
          text("role", "Business, city", { max: 80 })
        ]
      },
      text("text.faqTitle", "FAQ heading", { max: 80 }),
      { type: "tuples", key: "faqs", label: "Questions", labels: ["Question", "Answer"], types: ["text", "longtext"], max: [160, 800], titleIndex: 0, maxItems: 20, addLabel: "Add question" }
    ]
  },
  {
    id: "contact", title: "Contact & social", hint: "Where enquiries go and how people reach you.",
    fields: [
      text("email", "Contact email", { required: true, max: 120, email: true, hint: "Public address. Form messages are sent to the CONTACT_TO setting on the server." }),
      text("text.navCta", "Top bar button", { max: 40 }),
      text("text.contactTitle", "Contact heading", { max: 120 }),
      long("text.contactLead", "Contact intro", { max: 500, rows: 3 }),
      text("text.sendButton", "Form button text", { max: 40 }),
      lines("projectTypes", "Options in \"What do you need?\"", { required: true, maxItems: 20, max: 60, hint: "One per line. \"Other\" is always kept at the end." }),
      {
        type: "list", key: "socials", label: "Social links", titleKey: "label", minItems: 1, maxItems: 10, addLabel: "Add link",
        hint: "The FIRST link is used for the green floating chat button and the auto-reply email. The first four appear in the contact section.",
        fields: [
          { type: "select", key: "id", label: "Icon", options: SOCIAL_IDS, required: true },
          text("label", "Name", { required: true, max: 30 }),
          url("url", "Link", { required: true, max: 300, hint: "https://… or mailto:…" })
        ]
      }
    ]
  }
];

/* ---------- helpers ---------- */
class ValidationError extends Error { constructor(message) { super(message); this.status = 400; } }

const getPath = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
const setPath = (o, p, v) => { const ks = p.split("."); let t = o; ks.slice(0, -1).forEach((k) => { if (typeof t[k] !== "object" || t[k] === null || Array.isArray(t[k])) t[k] = {}; t = t[k]; }); t[ks[ks.length - 1]] = v; };

function str(v, f, multiline) {
  let s = typeof v === "string" ? v : v == null ? "" : String(v);
  s = s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u2028\u2029]/g, "");
  if (!multiline) s = s.replace(/\s*\n\s*/g, " ");
  s = s.trim();
  if (s.length > (f.max || 200)) throw new ValidationError(`"${f.label}" is too long (max ${f.max || 200} characters).`);
  return s;
}

function cleanUrl(s, f) {
  if (!s) return "";
  if (f.web) {
    let u; try { u = new URL(s); } catch (e) { throw new ValidationError(`"${f.label}" must be a full web address starting with https://`); }
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new ValidationError(`"${f.label}" must start with https://`);
    return f.key === "url" ? s.replace(/\/+$/, "") : s;
  }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s) || /^\/(?!\/)/.test(s) || s.startsWith("#")) return s;
  throw new ValidationError(`"${f.label}" must start with https://, mailto: or /`);
}

function cleanValue(f, v) {
  switch (f.type) {
    case "text": {
      const s = str(v, f);
      if (f.email && s && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) throw new ValidationError(`"${f.label}" must be a valid email address.`);
      if (f.pattern && s && !new RegExp(f.pattern).test(s)) throw new ValidationError(`"${f.label}" has characters that aren't allowed.`);
      return s;
    }
    case "longtext": return str(v, f, true);
    case "url": case "image": return cleanUrl(str(v, f), f.type === "image" ? { ...f, web: true } : f);
    case "color": { const s = str(v, { ...f, max: 9 }); if (s && !/^#[0-9a-fA-F]{6}$/.test(s)) throw new ValidationError(`"${f.label}" must be a colour like #1b2f57.`); return s; }
    case "bool": return v === true || v === "true";
    case "select": {
      const s = str(v, f);
      if (f.options && s && !f.options.includes(s)) throw new ValidationError(`"${f.label}" has an option that isn't allowed.`);
      return s;
    }
    case "icon": { const s = str(v, f); return ICONS.includes(s) ? s : ICONS[0]; }
    case "lines": {
      let arr = Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : [];
      arr = arr.map((x) => { let s = str(x, f); if (f.noComma) s = s.replace(/,/g, " ").replace(/\s+/g, " ").trim(); return s; }).filter(Boolean);
      if (arr.length > (f.maxItems || 30)) throw new ValidationError(`"${f.label}" has too many lines (max ${f.maxItems || 30}).`);
      return arr;
    }
    case "paras": {
      const arr = (Array.isArray(v) ? v : []).map((x) => str(x, f, true)).filter(Boolean);
      if (arr.length > (f.maxItems || 10)) throw new ValidationError(`"${f.label}" has too many paragraphs.`);
      return arr;
    }
    case "tuples": {
      const arr = Array.isArray(v) ? v : [];
      if (arr.length > (f.maxItems || 30)) throw new ValidationError(`"${f.label}" has too many items (max ${f.maxItems || 30}).`);
      const out = [];
      arr.forEach((row, i) => {
        row = Array.isArray(row) ? row : [];
        const cells = f.labels.map((lab, c) => cleanValue({ type: f.types[c], label: `${f.label} › ${lab}`, max: f.max[c], maxItems: 30, key: f.key }, row[c]));
        const empty = cells.every((x) => (Array.isArray(x) ? !x.length : !x));
        if (empty) return;
        const t = cells[f.titleIndex || 0];
        if (!t || (Array.isArray(t) && !t.length)) throw new ValidationError(`"${f.label}" item ${i + 1} needs a "${f.labels[f.titleIndex || 0]}".`);
        out.push(cells);
      });
      return out;
    }
    case "list": {
      const arr = Array.isArray(v) ? v : [];
      if (arr.length > (f.maxItems || 50)) throw new ValidationError(`"${f.label}" has too many items (max ${f.maxItems || 50}).`);
      if (arr.length < (f.minItems || 0)) throw new ValidationError(`"${f.label}" needs at least ${f.minItems} item.`);
      return arr.map((item, i) => {
        const out = {};
        item = item && typeof item === "object" ? item : {};
        f.fields.forEach((sf) => {
          const hidden = sf.showIf && !!item[sf.showIf.key] !== sf.showIf.value;
          let val;
          try { val = cleanValue({ ...sf, label: `${f.label} #${i + 1} › ${sf.label}` }, item[sf.key]); }
          catch (e) { if (hidden) val = ""; else throw e; }
          const missing = Array.isArray(val) ? !val.length : !val;
          if (sf.required && missing && !hidden) throw new ValidationError(`"${f.label}" #${i + 1}: "${sf.label}" is required.`);
          out[sf.key] = val;
        });
        if (f.key === "projects") {
          if (out.external && !out.link) throw new ValidationError(`Project #${i + 1} (${out.name}): add the website address.`);
          if (!out.external && !out.slug) throw new ValidationError(`Project #${i + 1} (${out.name}): add the GitHub Pages repo name.`);
          if (!out.ini) out.ini = out.name.slice(0, 2).toUpperCase();
          if (!out.g1) out.g1 = "#1d2027";
          if (!out.g2) out.g2 = "#3a3f4a";
        }
        return out;
      });
    }
    default: return v;
  }
}

// Cleans a full content document. Anything missing falls back to `current`. Unknown keys are dropped.
function sanitize(input, current) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ValidationError("Invalid content.");
  const out = {};
  sections.forEach((sec) => sec.fields.forEach((f) => {
    let v = getPath(input, f.key);
    if (v === undefined) v = getPath(current, f.key);
    let c = cleanValue(f, v);
    const empty = Array.isArray(c) ? !c.length : c === "";
    if (f.required && empty && f.type !== "bool") throw new ValidationError(`"${f.label}" can't be empty.`);
    setPath(out, f.key, c);
  }));
  if (!out.projectTypes.includes("Other")) out.projectTypes.push("Other");
  out.projects.forEach((p, i) => {
    if (!out.categories.includes(p.cat)) throw new ValidationError(`Project #${i + 1} (${p.name}): pick a category from the list.`);
  });
  return out;
}

module.exports = { sections, sanitize, ValidationError, getPath, setPath };
