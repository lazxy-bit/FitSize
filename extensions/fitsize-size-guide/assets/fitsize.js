(function () {
  if (window.__fitsizeLoaded) return;
  window.__fitsizeLoaded = true;

  var FONTS = {
    inherit: "inherit", arial: "Arial, Helvetica, sans-serif", georgia: "Georgia, 'Times New Roman', serif",
    verdana: "Verdana, Geneva, sans-serif", trebuchet: "'Trebuchet MS', Helvetica, sans-serif", courier: "'Courier New', monospace"
  };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function convert(text, from, to) {
    if (from === to) return text;
    var f = from === "CM" ? 1 / 2.54 : 2.54;
    return String(text).replace(/\d+(?:\.\d+)?/g, function (n) {
      var v = parseFloat(n) * f;
      return String(v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
    });
  }

  function range(text) {
    var m = String(text).match(/\d+(?:[.,]\d+)?/g);
    if (!m) return null;
    var nums = m.map(function (x) { return parseFloat(x.replace(",", ".")); });
    return [Math.min.apply(null, nums), Math.max.apply(null, nums)];
  }

  function track(root, chart, type) {
    try {
      fetch(root.getAttribute("data-track-url"), {
        method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: type, chartId: chart.id, productId: root.getAttribute("data-product-id") })
      }).catch(function () {});
    } catch (e) {}
  }

  function init(root) {
    if (root.__fitsizeInit) return;
    root.__fitsizeInit = true;
    var dataEl = root.querySelector("[data-fitsize-data]");
    var btn = root.querySelector("[data-fitsize-open]");
    var chart;
    try { chart = JSON.parse(dataEl.textContent); } catch (e) { return; }
    if (!chart || !chart.columns || !chart.rows) return;
    var st = chart.style || {}, cfg = chart.settings || {};
    var unit = cfg.defaultUnit === "IN" || cfg.defaultUnit === "CM" ? cfg.defaultUnit : chart.unit;
    var overlay, lastFocus, table, unitBtns = {}, resultEl, onKey;

    function renderTable() {
      var head = el("tr"), body = el("tbody");
      chart.columns.forEach(function (c) {
        head.appendChild(el("th", { scope: "col", text: c.label + (c.type === "measure" ? " (" + (unit === "IN" ? "in" : "cm") + ")" : "") }));
      });
      chart.rows.forEach(function (r) {
        var tr = el("tr");
        chart.columns.forEach(function (c) {
          var v = r.cells[c.id] || "";
          tr.appendChild(el("td", { class: c.type === "size" ? "fitsize-size" : "", text: c.type === "measure" ? convert(v, chart.unit, unit) : v }));
        });
        body.appendChild(tr);
      });
      table.replaceChildren(el("thead", {}, [head]), body);
    }

    function setUnit(u) {
      unit = u;
      Object.keys(unitBtns).forEach(function (k) { unitBtns[k].setAttribute("aria-pressed", String(k === u)); });
      renderTable();
    }

    function recommendUI() {
      var measureCols = chart.columns.filter(function (c) { return c.type === "measure"; });
      if (!chart.recommend || !measureCols.length) return null;
      var sel = el("select", { id: "fs-col" }, measureCols.map(function (c) { return el("option", { value: c.id, text: c.label }); }));
      var inp = el("input", { id: "fs-val", type: "number", inputmode: "decimal", min: "0", step: "0.1" });
      resultEl = el("div", { class: "fitsize-result", "aria-live": "polite" });
      var go = el("button", { type: "button", text: "Find my size" });
      go.addEventListener("click", function () {
        var v = parseFloat(inp.value);
        if (!isFinite(v) || v <= 0) { resultEl.textContent = "Please enter a valid measurement."; return; }
        var inChart = unit === chart.unit ? v : (unit === "IN" ? v * 2.54 : v / 2.54);
        var best = null, bestDist = Infinity, exact = false;
        chart.rows.forEach(function (r, i) {
          var rg = range(r.cells[sel.value]);
          if (!rg) return;
          var d = inChart < rg[0] ? rg[0] - inChart : inChart > rg[1] ? inChart - rg[1] : 0;
          if (d < bestDist || (d === bestDist && d > 0)) { best = i; bestDist = d; exact = d === 0; }
        });
        table.querySelectorAll("tr.fitsize-match").forEach(function (t) { t.classList.remove("fitsize-match"); });
        if (best === null) { resultEl.textContent = "We couldn't find a match."; return; }
        table.querySelectorAll("tbody tr")[best].classList.add("fitsize-match");
        var parts = chart.columns.filter(function (c) { return c.type === "size"; })
          .map(function (c) { return c.label + " " + chart.rows[best].cells[c.id]; });
        resultEl.textContent = "Recommended size: " + parts.join(" · ") + (exact ? "" : " (closest match - your measurement is outside the chart)");
        track(root, chart, "RECOMMENDATION");
      });
      return el("div", { class: "fitsize-section" }, [
        el("h3", { text: "Find my size" }),
        el("div", { class: "fitsize-rec" }, [
          el("label", {}, [el("span", { text: "Measurement" }), sel]),
          el("label", {}, [el("span", { text: "Value (" + (unit === "IN" ? "in" : "cm") + ")" }), inp]),
          go
        ]),
        resultEl,
        el("div", { class: "fitsize-note", text: "Recommendations are a guide. If you are between sizes, we suggest sizing up." })
      ]);
    }

    function open() {
      lastFocus = document.activeElement;
      table = el("table", { class: "fitsize-table", "data-style": st.tableStyle || "striped" });
      var close = el("button", { type: "button", class: "fitsize-close", "aria-label": "Close size guide", text: "\u00d7" });
      var cmB = el("button", { type: "button", text: "CM" }), inB = el("button", { type: "button", text: "IN" });
      unitBtns = { CM: cmB, IN: inB };
      cmB.addEventListener("click", function () { setUnit("CM"); });
      inB.addEventListener("click", function () { setUnit("IN"); });
      var kids = [
        el("div", { class: "fitsize-head" }, [
          el("div", {}, [
            el("p", { class: "fitsize-eyebrow", text: "FitSize \u00b7 Size Chart" }),
            el("h2", { class: "fitsize-title", id: "fs-title", text: chart.name })
          ]),
          close
        ]),
        el("div", { class: "fitsize-unit", role: "group", "aria-label": "Measurement unit" }, [cmB, inB]),
        el("div", { class: "fitsize-tablewrap" }, [table])
      ];
      if (chart.howToMeasure) {
        var illo = el("div", { class: "fitsize-measure-illo", "aria-hidden": "true" });
        illo.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 8h18v8H3zM7 8v4M11 8v3M15 8v4M19 8v3"/></svg>';
        var stepsWrap = el("div", {});
        chart.howToMeasure.split("\n").forEach(function (l) { if (l.trim()) stepsWrap.appendChild(el("p", { text: l })); });
        var sec = el("div", { class: "fitsize-section" }, [
          el("h3", { text: "How to measure" }),
          el("div", { class: "fitsize-measure-grid" }, [illo, stepsWrap])
        ]);
        kids.push(sec);
      }
      kids.push(recommendUI());
      var modal = el("div", { class: "fitsize-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "fs-title" }, kids);
      modal.style.setProperty("--fs-head-bg", st.headerBg || "#29251f");
      modal.style.setProperty("--fs-head-text", st.headerText || "#f8f5ef");
      modal.style.setProperty("--fs-accent", st.accent || "#9f252d");
      var font = FONTS[st.font] || FONTS[cfg.font] || "inherit";
      modal.style.setProperty("--fs-font", font);
      overlay = el("div", { class: "fitsize-overlay" }, [modal]);
      overlay.addEventListener("click", function (e) { if (e.target === overlay) closeModal(); });
      close.addEventListener("click", closeModal);
      onKey = function (e) {
        if (e.key === "Escape") return closeModal();
        if (e.key !== "Tab") return;
        var f = modal.querySelectorAll("button, select, input");
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      };
      document.addEventListener("keydown", onKey);
      document.body.appendChild(overlay);
      document.body.style.overflow = "hidden";
      setUnit(unit);
      close.focus();
      track(root, chart, "VIEW");
    }

    function closeModal() {
      if (!overlay) return;
      document.removeEventListener("keydown", onKey);
      overlay.remove(); overlay = null;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    btn.addEventListener("click", open);
  }

  function initAll() { document.querySelectorAll("[data-fitsize]").forEach(init); }
  initAll();
  document.addEventListener("shopify:section:load", initAll); // theme editor
})();
