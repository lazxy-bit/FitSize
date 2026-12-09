(function () {
  if (window.__fitsizeLoaded) return;
  window.__fitsizeLoaded = true;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) {
      if (c) n.appendChild(c);
    });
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
    var nums = m.map(function (x) {
      return parseFloat(x.replace(",", "."));
    });
    return [Math.min.apply(null, nums), Math.max.apply(null, nums)];
  }

  function track(root, chart, type) {
    try {
      fetch(root.getAttribute("data-track-url"), {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: type,
          chartId: chart.id,
          productId: root.getAttribute("data-product-id"),
        }),
      }).catch(function () {});
    } catch (e) {}
  }

  function measurementDiagram(chart) {
    var templates = {
      mens: "MENS", womens: "WOMENS", shoes: "SHOES", kids: "KIDS", bra: "BRA", ring: "RING",
      dog_clothing: "DOG", cat_clothing: "CAT", pet_collars: "COLLAR",
    };
    var signatures = {
      "chest,eu,hips,size,us,waist": "mens",
      "bust,eu,hips,size,uk,us,waist": "womens",
      "eu,foot,uk,usm,usw": "shoes",
      "age,chest,height,waist": "kids",
      "eu,uk,under,us": "bra",
      "circ,dia,eu,uk,us": "ring",
      "back,chest,neck,size,weight": "dog_clothing",
      "body,chest,neck,size,weight": "cat_clothing",
      "chest,neck,size,width": "pet_collars",
    };
    var key = chart.templateKey;
    if (!key && !chart.category) {
      key = signatures[chart.columns.map(function (c) { return c.id; }).sort().join(",")];
    }
    var kind = Object.prototype.hasOwnProperty.call(templates, key) ? templates[key] : chart.category;
    var drawings = {
      MENS: '<path d="M56 22L36 32L18 80L34 86L48 54V124H112V54L126 86L142 80L124 32L104 22Q80 40 56 22Z"/><path d="M48 62H112M48 88H112M48 112H112" stroke="currentColor" stroke-dasharray="4 3"/>',
      WOMENS: '<path d="M60 20L44 28L34 60L48 66L54 50L60 76L40 124H120L100 76L106 50L112 66L126 60L116 28L100 20Q80 38 60 20Z"/><path d="M50 54H110M60 76H100M48 106H112" stroke="currentColor" stroke-dasharray="4 3"/>',
      SHOES: '<path d="M36 86L40 52L58 58L72 78L102 90L128 94Q142 98 140 112H28V98Z"/><path d="M28 106H140M62 68L74 62M70 78L82 72M80 84L92 78"/><path d="M28 128H140M28 122V134M140 122V134" stroke="currentColor"/>',
      KIDS: '<circle cx="80" cy="26" r="13"/><path d="M64 44H96L114 80L104 86L94 66V94L100 126H84L80 100L76 126H60L66 94V66L56 86L46 80Z"/><path d="M66 62H94M66 82H94M28 13V126M22 13H34M22 126H34" stroke="currentColor" stroke-dasharray="4 3"/>',
      BRA: '<path d="M36 72L44 30H54L60 58M124 72L116 30H106L100 58M26 78Q30 52 54 58Q74 60 80 80Q86 60 106 58Q130 52 134 78L130 102H30Z"/><path d="M28 82Q54 102 80 82Q106 102 132 82M30 110H130M30 105V115M130 105V115" stroke="currentColor"/>',
      RING: '<circle cx="80" cy="70" r="44"/><circle cx="80" cy="70" r="31"/><path d="M49 70H111M49 64V76M111 64V76" stroke="currentColor"/><path d="M40 124H120M50 124V118M65 124V118M80 124V118M95 124V118M110 124V118" stroke="currentColor"/>',
      DOG: '<path d="M34 70L22 46L34 32L52 40L64 64H116L136 48L140 54L124 76V120H112L108 92H64L58 120H46V82L30 78Z"/><path d="M34 32L34 54L46 50M48 56L62 64M68 64V94M64 56H114" stroke="currentColor" stroke-dasharray="4 3"/>',
      CAT: '<path d="M30 62L28 32L42 42L56 30L58 62L70 70H108Q132 48 132 72Q132 86 116 86V120H104L100 94H66L58 120H46V80Z"/><path d="M32 68H58M72 70V94M66 60H108" stroke="currentColor" stroke-dasharray="4 3"/>',
      COLLAR: '<ellipse cx="80" cy="58" rx="48" ry="24"/><path d="M32 58V80C32 112 128 112 128 80V58"/><rect x="68" y="76" width="24" height="24" rx="3"/><path d="M38 68Q80 92 122 68M140 58V80M135 58H145M135 80H145" stroke="currentColor" stroke-dasharray="4 3"/>',
    };
    var drawing = Object.prototype.hasOwnProperty.call(drawings, kind) ? drawings[kind] :
      '<rect x="24" y="48" width="112" height="44" rx="6"/><path d="M40 48V72M56 48V64M72 48V72M88 48V64M104 48V72M120 48V64" stroke="currentColor"/>';
    return '<svg width="150" height="135" viewBox="0 0 160 140" fill="none" stroke="#29251f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + drawing + '</svg>';
  }

  function init(root) {
    if (root.__fitsizeInit) return;
    root.__fitsizeInit = true;
    // If placed inside a narrow product-info column, move below the product section for full width
    var prodSection = root.closest(".shopify-section, section");
    if (prodSection && prodSection.parentNode && (root.offsetWidth < 720 || root.closest("[class*='product']"))) {
      prodSection.parentNode.insertBefore(root, prodSection.nextSibling);
    }
    var dataEl = root.querySelector("[data-fitsize-data]");
    if (!dataEl) return;

    var chart;
    try {
      chart = JSON.parse(dataEl.textContent);
    } catch (e) {
      return;
    }
    if (!chart || !chart.columns || !chart.rows) return;

    var variantData = { variants: [], sizeOptionIndex: 0, selectedVariantId: null };
    var varEl = root.querySelector("[data-fitsize-variants]");
    if (varEl) {
      try {
        variantData = JSON.parse(varEl.textContent) || variantData;
      } catch (e) {}
    }

    var cfg = chart.settings || {};
    var style = chart.style || {};
    var fonts = {
      inherit: "inherit",
      arial: "Arial, Helvetica, sans-serif",
      georgia: "Georgia, 'Times New Roman', serif",
      verdana: "Verdana, Geneva, sans-serif",
      trebuchet: "'Trebuchet MS', Helvetica, sans-serif",
      courier: "'Courier New', monospace",
    };
    function color(value, fallback) {
      return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
    }
    root.style.setProperty("--fitsize-header-bg", color(style.headerBg, "#111111"));
    root.style.setProperty("--fitsize-header-text", color(style.headerText, "#ffffff"));
    root.style.setProperty("--fitsize-accent", color(style.accent, "#111111"));
    root.style.setProperty("--fitsize-font", fonts[style.font] || fonts[cfg.font] || "inherit");
    root.setAttribute("data-fitsize-table-style",
      ["striped", "bordered", "plain"].indexOf(style.tableStyle) >= 0 ? style.tableStyle : "striped");
    var unit = cfg.defaultUnit === "IN" || cfg.defaultUnit === "CM" ? cfg.defaultUnit : chart.unit;
    var unitsWrap = root.querySelector("[data-fitsize-units]");
    var tableWrap = root.querySelector("[data-fitsize-tablewrap]");
    var selectedWrap = root.querySelector("[data-fitsize-selected]");
    var howWrap = root.querySelector("[data-fitsize-how]");
    var recWrap = root.querySelector("[data-fitsize-rec]");
    var table = el("table", { class: "fitsize-table" });
    var unitBtns = {};
    var selectedSize = null;
    var sizeCol = chart.columns.find(function (c) { return c.type === "size"; }) || chart.columns[0];

    function findVariantForSize(sizeLabel) {
      var target = String(sizeLabel || "").trim().toLowerCase();
      if (!target || !variantData.variants.length) return null;
      var idx = variantData.sizeOptionIndex || 0;
      var matches = variantData.variants.filter(function (v) {
        var opt = (v.options && v.options[idx]) || v.title || "";
        return String(opt).trim().toLowerCase() === target;
      });
      if (!matches.length) return null;
      return matches.find(function (v) { return v.available; }) || matches[0];
    }

    function syncShopifyVariant(variant, sizeLabel) {
      if (!variant) return;
      var forms = document.querySelectorAll('form[action*="/cart/add"]');
      forms.forEach(function (form) {
        var idInput = form.querySelector('input[name="id"], select[name="id"]');
        if (idInput) {
          idInput.value = String(variant.id);
          idInput.dispatchEvent(new Event("change", { bubbles: true }));
          idInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      var target = String(sizeLabel || "").trim().toLowerCase();
      document.querySelectorAll('input[type="radio"], select[name^="options"]').forEach(function (ctrl) {
        if (ctrl.tagName === "INPUT" && String(ctrl.value).trim().toLowerCase() === target && !ctrl.checked) {
          ctrl.click();
        } else if (ctrl.tagName === "SELECT") {
          Array.prototype.forEach.call(ctrl.options, function (o) {
            if (String(o.value).trim().toLowerCase() === target && ctrl.value !== o.value) {
              ctrl.value = o.value;
              ctrl.dispatchEvent(new Event("change", { bubbles: true }));
            }
          });
        }
      });
      try {
        var u = new URL(window.location.href);
        u.searchParams.set("variant", String(variant.id));
        window.history.replaceState({}, "", u.toString());
      } catch (e) {}
    }

    function updateSelectedBar() {
      if (!selectedWrap) return;
      if (!selectedSize) {
        selectedWrap.replaceChildren(
          el("span", { text: "Select a size row below to choose your product size." }),
        );
        return;
      }
      var clearBtn = el("button", { type: "button", class: "fitsize-clear-btn", text: "Change size" });
      clearBtn.addEventListener("click", function () {
        selectedSize = null;
        renderTable();
        updateSelectedBar();
      });
      selectedWrap.replaceChildren(
        el("span", {}, [
          document.createTextNode("Selected size: "),
          el("strong", { text: selectedSize }),
        ]),
        clearBtn,
      );
    }

    function selectRow(sizeLabel, variant) {
      if (variant && !variant.available) return;
      selectedSize = sizeLabel;
      if (variant) syncShopifyVariant(variant, sizeLabel);
      renderTable();
      updateSelectedBar();
    }

    function renderTable() {
      var head = el("tr");
      var body = el("tbody");
      chart.columns.forEach(function (c) {
        head.appendChild(
          el("th", {
            scope: "col",
            text: c.label + (c.type === "measure" ? " (" + (unit === "IN" ? "in" : "cm") + ")" : ""),
          }),
        );
      });
      var validRows = chart.rows.filter(function (r) {
        return chart.columns.some(function (c) {
          return String((r.cells && r.cells[c.id]) || "").trim() !== "";
        });
      });
      var hasSizeVariants = validRows.some(function (r) {
        var lbl = String((r.cells && sizeCol && r.cells[sizeCol.id]) || "").trim();
        return Boolean(findVariantForSize(lbl));
      });
      validRows.forEach(function (r) {
        var sizeLabel = String((r.cells && sizeCol && r.cells[sizeCol.id]) || "").trim();
        var variant = findVariantForSize(sizeLabel);
        var isAvailable = !hasSizeVariants || (variant && variant.available);
        var isSelected = selectedSize && sizeLabel.toLowerCase() === selectedSize.toLowerCase();

        var tr = el("tr", {
          class: !isAvailable
            ? "fitsize-row--unavailable"
            : isSelected
              ? "fitsize-row--selectable fitsize-row--selected"
              : "fitsize-row--selectable",
          tabindex: isAvailable ? "0" : "-1",
          role: "button",
          "aria-pressed": String(Boolean(isSelected)),
          "aria-disabled": String(!isAvailable),
        });

        if (isAvailable) {
          tr.addEventListener("click", function () {
            selectRow(sizeLabel, variant);
          });
          tr.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              selectRow(sizeLabel, variant);
            }
          });
        }

        chart.columns.forEach(function (c) {
          var v = r.cells[c.id] || "";
          tr.appendChild(
            el("td", {
              text: c.type === "measure" ? convert(v, chart.unit, unit) : v,
            }),
          );
        });
        body.appendChild(tr);
      });
      table.replaceChildren(el("thead", {}, [head]), body);
    }

    function setUnit(u) {
      unit = u;
      Object.keys(unitBtns).forEach(function (k) {
        unitBtns[k].setAttribute("aria-pressed", String(k === u));
      });
      renderTable();
    }

    var cmB = el("button", { type: "button", text: "CM" });
    var inB = el("button", { type: "button", text: "IN" });
    unitBtns = { CM: cmB, IN: inB };
    cmB.addEventListener("click", function () { setUnit("CM"); });
    inB.addEventListener("click", function () { setUnit("IN"); });
    if (unitsWrap) unitsWrap.replaceChildren(cmB, inB);
    if (tableWrap) tableWrap.replaceChildren(table);
    setUnit(unit);
    updateSelectedBar();

    if (howWrap) {
      var lines = (chart.howToMeasure || "")
        .split("\n")
        .map(function (l) { return l.trim(); })
        .filter(Boolean);
      howWrap.hidden = !lines.length;
      var illo = el("div", { class: "fitsize-how-illo", "aria-hidden": "true" });
      illo.innerHTML = measurementDiagram(chart);
      var ol = el("ol", { class: "fitsize-how-list" }, lines.map(function (l, idx) {
        return el("li", { class: "fitsize-how-item" }, [
          el("span", { class: "fitsize-how-num", text: String(idx + 1) }),
          el("span", { text: l }),
        ]);
      }));
      howWrap.replaceChildren(
        el("div", { class: "fitsize-how-grid" }, [
          el("h3", { class: "fitsize-how-heading", text: "How to Measure" }),
          illo,
          ol,
        ]),
      );
    }

    var measureCols = chart.columns.filter(function (c) { return c.type === "measure"; });
    if (recWrap && chart.recommend && measureCols.length) {
      var sel = el("select", { "aria-label": "Measurement" }, measureCols.map(function (c) {
        return el("option", { value: c.id, text: c.label });
      }));
      var inp = el("input", { type: "number", step: "0.1", placeholder: "Value" });
      var go = el("button", { type: "button", text: "Find my size" });
      var resultEl = el("div", { class: "fitsize-result", "aria-live": "polite" });

      go.addEventListener("click", function () {
        var val = parseFloat(inp.value);
        if (!isFinite(val)) {
          resultEl.textContent = "Enter a number to get a size recommendation.";
          return;
        }
        var colId = sel.value;
        var sizeCol = chart.columns.find(function (c) { return c.type === "size"; }) || chart.columns[0];
        var best = -1;
        var bestDist = Infinity;
        chart.rows.forEach(function (r, idx) {
          var rg = range(convert(r.cells[colId] || "", chart.unit, unit));
          if (!rg) return;
          var d = val < rg[0] ? rg[0] - val : val > rg[1] ? val - rg[1] : 0;
          if (d < bestDist) {
            bestDist = d;
            best = idx;
          }
        });
        var rows = table.querySelectorAll("tbody tr");
        rows.forEach(function (tr, i) { tr.classList.toggle("fitsize-match", i === best); });
        resultEl.textContent =
          best >= 0
            ? "Recommended size: " + (chart.rows[best].cells[sizeCol.id] || "")
            : "No matching size found.";
        track(root, chart, "RECOMMENDATION");
      });

      recWrap.replaceChildren(
        el("div", { class: "fitsize-section" }, [
          el("h3", { text: "Find my size" }),
          el("div", { class: "fitsize-rec" }, [
            el("label", { text: "Measurement" }, [sel]),
            el("label", { text: "Your measurement" }, [inp]),
            go,
          ]),
          resultEl,
          el("div", { class: "fitsize-note", text: "Recommendations are a guide. If you are between sizes, we suggest sizing up." }),
        ]),
      );
    }

    track(root, chart, "VIEW");
  }

  function boot() {
    document.querySelectorAll("[data-fitsize]").forEach(init);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("shopify:section:load", boot);
})();
