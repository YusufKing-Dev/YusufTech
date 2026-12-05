(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var state = { schema: [], icons: [], data: null, saved: null, current: "general", storage: "file", busy: false };
  var openItems = new WeakMap();

  /* ---------- tiny helpers ---------- */
  function h(tag, a, kids) {
    var el = document.createElement(tag);
    Object.keys(a || {}).forEach(function (k) {
      var v = a[k];
      if (v === false || v == null) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  function getP(o, p) { return p.split(".").reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function setP(o, p, v) {
    var ks = p.split("."), t = o;
    ks.slice(0, -1).forEach(function (k) { if (typeof t[k] !== "object" || t[k] === null) t[k] = {}; t = t[k]; });
    t[ks[ks.length - 1]] = v;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function grow(ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight + 2, 560) + "px"; }

  var toastTimer;
  function toast(msg, bad) {
    var t = $("toast"); t.textContent = msg; t.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = "toast"; }, bad ? 6000 : 3200);
  }

  /* ---------- dirty tracking ---------- */
  var tick = false;
  function changed() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; refreshStatus(); }); }
  function isDirty() { return !!state.data && JSON.stringify(state.data) !== JSON.stringify(state.saved); }
  function refreshStatus() {
    var d = isDirty();
    $("status").textContent = d ? "Unsaved changes" : "All saved";
    $("status").className = "status" + (d ? " dirty" : "");
    $("savemsg").textContent = d ? "You have unsaved changes" : "No changes";
    $("save").disabled = !d || state.busy; $("discard").disabled = !d || state.busy;
    $("savebar").classList.toggle("on", d);
  }
  window.addEventListener("beforeunload", function (e) { if (isDirty()) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- accessors ---------- */
  function accTop(f) { return { get: function () { return getP(state.data, f.key); }, set: function (v) { setP(state.data, f.key, v); changed(); } }; }
  function accObj(obj, key, after) { return { get: function () { return obj[key]; }, set: function (v) { obj[key] = v; changed(); if (after) after(key); } }; }
  function accArr(arr, i, after) { return { get: function () { return arr[i]; }, set: function (v) { arr[i] = v; changed(); if (after) after(i); } }; }

  /* ---------- field widgets ---------- */
  function wrapField(f, control, extra) {
    var kids = [h("span", { class: "lbl", text: f.label })];
    kids.push(control);
    if (f.hint) kids.push(h("span", { class: "hint", text: f.hint }));
    return h("label", { class: "fld" + (extra ? " " + extra : "") }, kids);
  }
  function optionsFor(f) {
    if (f.optionsFrom) return (getP(state.data, f.optionsFrom) || []).map(function (x) { return String(x).trim(); }).filter(Boolean);
    if (f.type === "icon") return state.icons;
    return f.options || [];
  }

  function renderField(f, acc) {
    var t = f.type, el;
    if (t === "text" || t === "url" || t === "image") {
      var inp = h("input", { type: "text", value: acc.get() == null ? "" : acc.get(), maxlength: f.max || null, autocomplete: "off", autocapitalize: "none", spellcheck: "false",
        inputmode: t === "url" || t === "image" ? "url" : (f.email ? "email" : null) });
      inp.addEventListener("input", function () { acc.set(inp.value); if (prev) prev.src = inp.value.trim(); });
      var prev = null, kids = [inp];
      if (t === "image") {
        prev = h("img", { class: "prev", alt: "", loading: "lazy", src: inp.value.trim() || null });
        prev.addEventListener("error", function () { prev.hidden = true; }); prev.addEventListener("load", function () { prev.hidden = false; });
        kids.push(prev);
      }
      el = wrapField(f, h("span", { class: "ctl" }, kids));
    } else if (t === "longtext") {
      var ta = h("textarea", { rows: f.rows || 3, maxlength: f.max || null }); ta.value = acc.get() || "";
      ta.addEventListener("input", function () { acc.set(ta.value); grow(ta); });
      el = wrapField(f, ta); requestAnimationFrame(function () { grow(ta); });
    } else if (t === "lines") {
      var tl = h("textarea", { rows: 3, spellcheck: "true" }); tl.value = (acc.get() || []).join("\n");
      tl.addEventListener("input", function () { acc.set(tl.value.split("\n")); grow(tl); });
      if (f.key === "categories") tl.addEventListener("change", refreshCategorySelects);
      el = wrapField(f, tl); requestAnimationFrame(function () { grow(tl); });
    } else if (t === "color") {
      var cur = acc.get() || "#1d2027";
      var pick = h("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(cur) ? cur : "#1d2027", "aria-label": f.label });
      var hex = h("input", { type: "text", value: cur, maxlength: 7, autocomplete: "off", spellcheck: "false" });
      pick.addEventListener("input", function () { hex.value = pick.value; acc.set(pick.value); });
      hex.addEventListener("input", function () { if (/^#[0-9a-f]{6}$/i.test(hex.value)) pick.value = hex.value; acc.set(hex.value); });
      el = wrapField(f, h("span", { class: "ctl color" }, [pick, hex]));
    } else if (t === "bool") {
      var cb = h("input", { type: "checkbox" }); cb.checked = !!acc.get();
      cb.addEventListener("change", function () { acc.set(cb.checked); });
      el = h("label", { class: "fld sw" }, [cb, h("span", { class: "track", "aria-hidden": "true" }), h("span", { class: "swtxt" }, [h("span", { class: "lbl", text: f.label }), f.hint ? h("span", { class: "hint", text: f.hint }) : null])]);
    } else if (t === "select" || t === "icon") {
      var sel = h("select", { "data-from": f.optionsFrom || null }), opts = optionsFor(f), val = acc.get() == null ? "" : String(acc.get());
      if (val && opts.indexOf(val) < 0) opts = opts.concat([val]);
      if (!val) sel.appendChild(h("option", { value: "", text: "Choose…" }));
      opts.forEach(function (o) { sel.appendChild(h("option", { value: o, text: o })); });
      sel.value = val;
      sel.addEventListener("change", function () { acc.set(sel.value); });
      el = wrapField(f, sel);
    } else if (t === "paras") { el = parasField(f, acc); }
    else if (t === "tuples") { el = tuplesField(f, acc); }
    else if (t === "list") { el = listField(f, acc); }
    else el = h("div");
    return el;
  }

  // When the category list changes, refill the category pickers that are already on screen.
  function refreshCategorySelects() {
    var opts = optionsFor({ optionsFrom: "categories" });
    Array.prototype.forEach.call(document.querySelectorAll('select[data-from="categories"]'), function (sel) {
      var v = sel.value; sel.textContent = "";
      var all = opts.indexOf(v) < 0 && v ? opts.concat([v]) : opts;
      all.forEach(function (o) { sel.appendChild(h("option", { value: o, text: o })); });
      sel.value = v;
    });
  }

  /* paragraphs: a list of textareas */
  function parasField(f, acc) {
    var box = h("div", { class: "paras" }), wrap = h("section", { class: "listf" }, [h("div", { class: "listf-h" }, [h("h3", { text: f.label })]), f.hint ? h("p", { class: "hint", text: f.hint }) : null, box]);
    function arr() { var a = acc.get(); if (!Array.isArray(a)) { a = []; acc.set(a); } return a; }
    function draw() {
      box.textContent = "";
      arr().forEach(function (p, i) {
        var ta = h("textarea", { rows: 3, maxlength: f.max || null, "aria-label": f.label + " " + (i + 1) }); ta.value = p;
        ta.addEventListener("input", function () { arr()[i] = ta.value; changed(); grow(ta); });
        var rm = h("button", { type: "button", class: "mini danger", text: "Remove", onclick: function () { arr().splice(i, 1); changed(); draw(); } });
        box.appendChild(h("div", { class: "para" }, [ta, rm]));
        requestAnimationFrame(function () { grow(ta); });
      });
      add.hidden = arr().length >= (f.maxItems || 10);
    }
    var add = h("button", { type: "button", class: "btn btn-ghost add", text: "+ Add paragraph", onclick: function () { arr().push(""); changed(); draw(); var t = box.querySelector(".para:last-child textarea"); if (t) t.focus(); } });
    wrap.appendChild(add); draw(); return wrap;
  }

  /* shared repeatable-card shell */
  function cardList(f, acc, cfg) {
    var count = h("span", { class: "count" }), box = h("div", { class: "items" });
    var wrap = h("section", { class: "listf" }, [h("div", { class: "listf-h" }, [h("h3", { text: f.label }), count]), f.hint ? h("p", { class: "hint", text: f.hint }) : null, box]);
    function arr() { var a = acc.get(); if (!Array.isArray(a)) { a = []; acc.set(a); } return a; }
    var add = h("button", { type: "button", class: "btn btn-ghost add", text: "+ " + (f.addLabel || "Add"), onclick: function () {
      var item = cfg.blank(); arr().push(item); openItems.set(item, true); changed(); draw();
      var last = box.lastElementChild; if (last) { last.scrollIntoView({ block: "center", behavior: "smooth" }); var i = last.querySelector("input,textarea,select"); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 350); }
    } });

    function itemEl(item, i) {
      var a = arr(), titleEl = h("span", { class: "it-title" }), badge = h("span", { class: "badge" }), chev = h("span", { class: "chev", "aria-hidden": "true" });
      var head = h("button", { type: "button", class: "it-head", "aria-expanded": "false" }, [h("span", { class: "it-num", text: String(i + 1) }), titleEl, badge, chev]);
      var body = h("div", { class: "it-body" }), built = false;
      var root = h("div", { class: "item" }, [head, body]);
      function refreshHead() { titleEl.textContent = cfg.title(item) || "New item"; var b = cfg.badge && cfg.badge(item); badge.textContent = b || ""; badge.hidden = !b; }
      function build() {
        if (built) return; built = true;
        cfg.fields(item, refreshHead).forEach(function (n) { body.appendChild(n); });
        var up = h("button", { type: "button", class: "mini", text: "↑ Up", onclick: function () { move(i, -1); } });
        var down = h("button", { type: "button", class: "mini", text: "↓ Down", onclick: function () { move(i, 1); } });
        var del = h("button", { type: "button", class: "mini danger", text: "Delete", onclick: function () {
          if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Tap again to delete"; setTimeout(function () { delete del.dataset.sure; del.textContent = "Delete"; }, 3000); return; }
          arr().splice(arr().indexOf(item), 1); changed(); draw();
        } });
        up.disabled = i === 0; down.disabled = i === a.length - 1;
        body.appendChild(h("div", { class: "it-actions" }, [up, down, del]));
        cfg.apply(item, body);
      }
      function setOpen(o) { openItems.set(item, o); root.classList.toggle("open", o); head.setAttribute("aria-expanded", o ? "true" : "false"); if (o) build(); }
      head.addEventListener("click", function () { setOpen(!openItems.get(item)); });
      refreshHead(); if (openItems.get(item)) setOpen(true);
      return root;
    }
    function move(i, d) { var a = arr(), j = i + d; if (j < 0 || j >= a.length) return; var t = a[i]; a[i] = a[j]; a[j] = t; changed(); draw(); }
    function draw() { box.textContent = ""; arr().forEach(function (it, i) { box.appendChild(itemEl(it, i)); }); count.textContent = arr().length + (arr().length === 1 ? " item" : " items"); add.hidden = arr().length >= (f.maxItems || 50); }
    wrap.appendChild(add); draw(); return wrap;
  }

  function showIfApply(f) {
    return function (item, body) {
      f.fields.forEach(function (sf) {
        if (!sf.showIf) return;
        var n = body.querySelector('[data-key="' + sf.key + '"]'); if (n) n.hidden = !!item[sf.showIf.key] !== sf.showIf.value;
      });
    };
  }
  function blankFor(sf) {
    if (sf.type === "bool") return false; if (sf.type === "lines") return [];
    if (sf.type === "color") return "#1d2027";
    if (sf.type === "select") { var o = optionsFor(sf); return o[0] || ""; }
    return "";
  }

  function listField(f, acc) {
    var apply = showIfApply(f);
    return cardList(f, acc, {
      blank: function () { var o = {}; f.fields.forEach(function (sf) { o[sf.key] = blankFor(sf); }); if (f.key === "projects") { o.stack = "HTML · CSS · JS"; o.g2 = "#3a3f4a"; } return o; },
      title: function (it) { return it[f.titleKey]; },
      badge: function (it) { return f.badgeKey && it[f.badgeKey] ? f.badgeText : ""; },
      fields: function (item, refreshHead) {
        return f.fields.map(function (sf) {
          var node = renderField(sf, accObj(item, sf.key, refreshHead));
          if (sf.showIf) node.setAttribute("data-key", sf.key);
          return node;
        });
      },
      apply: function (item, body) { apply(item, body); body.addEventListener("change", function () { apply(item, body); }); }
    });
  }

  function tuplesField(f, acc) {
    return cardList(f, acc, {
      blank: function () { return f.types.map(function (t) { return t === "lines" ? [] : t === "icon" ? state.icons[0] : ""; }); },
      title: function (row) { var v = row[f.titleIndex || 0]; return Array.isArray(v) ? v.join(", ") : v; },
      fields: function (row, refreshHead) {
        return f.labels.map(function (lab, c) {
          var cell = { type: f.types[c], label: lab, max: f.max && f.max[c], key: f.key + "." + c, rows: 3 };
          return renderField(cell, accArr(row, c, refreshHead));
        });
      },
      apply: function () {}
    });
  }

  /* ---------- sections ---------- */
  function tabs() {
    var list = state.schema.map(function (s) { return { id: s.id, title: s.title }; }).concat([{ id: "backup", title: "Backup & reset" }]);
    ["tabs", "side"].forEach(function (id) {
      var nav = $(id); nav.textContent = "";
      list.forEach(function (s) {
        nav.appendChild(h("button", { type: "button", class: "tab" + (s.id === state.current ? " on" : ""), "aria-current": s.id === state.current ? "page" : null, text: s.title, onclick: function () { go(s.id); } }));
      });
    });
    var on = $("tabs").querySelector(".on"); if (on && on.scrollIntoView) { var box = $("tabs"); box.scrollLeft = on.offsetLeft - 16; }
  }
  function go(id) { state.current = id; try { history.replaceState(null, "", "#" + id); } catch (e) {} tabs(); render(); window.scrollTo(0, 0); }
  function rerender() { var y = window.scrollY; render(); window.scrollTo(0, y); }

  function render() {
    var main = $("main"); main.textContent = "";
    if (state.storage === "none") main.appendChild(h("div", { class: "note warn", text: "Saving is switched off: no database is connected yet. Add Upstash Redis in Vercel (Storage tab), redeploy, and saving will work." }));
    if (state.current === "backup") { main.appendChild(backup()); return; }
    var sec = state.schema.filter(function (s) { return s.id === state.current; })[0] || state.schema[0];
    main.appendChild(h("div", { class: "sec-head" }, [h("h1", { text: sec.title }), sec.hint ? h("p", { text: sec.hint }) : null]));
    var form = h("div", { class: "form" });
    sec.fields.forEach(function (f) { form.appendChild(renderField(f, accTop(f))); });
    main.appendChild(form);
  }

  function backup() {
    var file = h("input", { type: "file", accept: "application/json,.json", class: "file", "aria-label": "Choose a backup file" });
    file.addEventListener("change", function () {
      var fl = file.files[0]; if (!fl) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var j = JSON.parse(rd.result), c = j && j.content ? j.content : j;
          if (!c || typeof c !== "object" || Array.isArray(c)) throw new Error("bad");
          Object.keys(c).forEach(function (k) { state.data[k] = c[k]; });
          changed(); toast("Backup loaded. Check it, then press Save changes.");
        } catch (e) { toast("That file isn't a valid backup.", true); }
        file.value = "";
      };
      rd.readAsText(fl);
    });
    var reset = h("button", { type: "button", class: "btn btn-danger", text: "Reset everything to the original content", onclick: function () {
      if (!reset.dataset.sure) { reset.dataset.sure = "1"; reset.textContent = "Tap again to confirm reset"; setTimeout(function () { delete reset.dataset.sure; reset.textContent = "Reset everything to the original content"; }, 4000); return; }
      api("POST", "/api/admin/reset", {}).then(function (r) { state.data = clone(r.content); state.saved = clone(r.content); render(); refreshStatus(); toast("Reset to the original content."); }).catch(function (e) { toast(e.message, true); });
    } });
    var modeText = { kv: "Connected: your changes are saved to your database.", file: "Local mode: changes are saved to data/content.json on this computer.", none: "Not connected: add Upstash Redis on Vercel to enable saving." }[state.storage];
    return h("div", null, [
      h("div", { class: "sec-head" }, [h("h1", { text: "Backup & reset" }), h("p", { text: "Download a copy of everything, restore one, or start over." })]),
      h("div", { class: "card" }, [h("h3", { text: "Storage" }), h("p", { text: modeText })]),
      h("div", { class: "card" }, [h("h3", { text: "Download a backup" }), h("p", { text: "Saves all your content as a file you can keep." }),
        h("button", { type: "button", class: "btn btn-ghost", text: "Download backup", onclick: function () {
          var a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ content: state.saved }, null, 2)], { type: "application/json" })), download: "yusuftech-content-" + new Date().toISOString().slice(0, 10) + ".json" });
          document.body.appendChild(a); a.click(); a.remove();
        } })]),
      h("div", { class: "card" }, [h("h3", { text: "Restore from a backup" }), h("p", { text: "Pick a backup file. It loads into the editor and only goes live when you press Save changes." }), file]),
      h("div", { class: "card" }, [h("h3", { text: "Start over" }), h("p", { text: "Removes all your saved edits and brings back the original content from the code. Download a backup first." }), reset])
    ]);
  }

  /* ---------- network ---------- */
  function api(method, url, body) {
    return fetch(url, { method: method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" })
      .then(function (r) {
        if (r.status === 401) { toast("Your session ended. Signing you in again…", true); setTimeout(function () { location.reload(); }, 1200); throw new Error("Session ended."); }
        return r.json().catch(function () { return { ok: false, error: "Unexpected response." }; });
      })
      .then(function (j) { if (!j.ok) throw new Error(j.error || "Something went wrong."); return j; });
  }

  function save() {
    if (state.busy || !isDirty()) return;
    state.busy = true; $("save").textContent = "Saving…"; refreshStatus();
    api("PUT", "/api/admin/content", { content: state.data }).then(function (r) {
      state.data = clone(r.content); state.saved = clone(r.content);
      toast("Saved. The live site updates within a few seconds.");
      rerender();
    }).catch(function (e) { toast(e.message, true); }).then(function () { state.busy = false; $("save").textContent = "Save changes"; refreshStatus(); });
  }

  $("save").addEventListener("click", save);
  $("discard").addEventListener("click", function () { state.data = clone(state.saved); rerender(); refreshStatus(); toast("Changes discarded."); });
  $("logout").addEventListener("click", function () {
    if (isDirty() && !window.confirm("You have unsaved changes. Sign out anyway?")) return;
    api("POST", "/api/admin/logout", {}).then(function () { location.reload(); }).catch(function () { location.reload(); });
  });
  document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); } });

  api("GET", "/api/admin/content").then(function (r) {
    state.schema = r.schema; state.icons = r.icons || []; state.storage = r.storage;
    state.data = clone(r.content); state.saved = clone(r.content);
    var hash = location.hash.replace("#", "");
    if (hash && (hash === "backup" || state.schema.some(function (s) { return s.id === hash; }))) state.current = hash;
    else state.current = state.schema[0].id;
    tabs(); render(); refreshStatus();
  }).catch(function (e) { $("main").textContent = ""; $("main").appendChild(h("p", { class: "note warn", text: "Could not load your content: " + e.message })); });
})();
