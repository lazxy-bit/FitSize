import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { TEMPLATES, blankChart, templateToChart } from "../app/utils/templates.js";

const source = readFileSync(new URL("../extensions/fitsize-size-guide/assets/fitsize.js", import.meta.url), "utf8");
const liquid = readFileSync(new URL("../extensions/fitsize-size-guide/snippets/fitsize-popup.liquid", import.meta.url), "utf8");

class Element {
  children = [];
  attributes = {};
  style = { setProperty() {} };
  setAttribute(key, value) { this.attributes[key] = value; }
  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  addEventListener() {}
  closest() { return null; }
}

test("all templates and blank charts omit howToMeasure content", () => {
  for (const template of TEMPLATES) {
    assert.equal(template.howToMeasure, "");
    assert.equal(templateToChart(template).howToMeasure, "");
  }
  assert.equal(blankChart().howToMeasure, "");
});

test("storefront snippet and script do not render any How to Measure section or diagram", () => {
  assert.equal(liquid.includes("data-fitsize-how"), false);
  const queried = [];
  const root = new Element();
  const legacyChart = {
    ...templateToChart(TEMPLATES[0]),
    howToMeasure: "Legacy instructions that should not render.",
  };
  root.querySelector = (selector) => {
    queried.push(selector);
    if (selector === "[data-fitsize-data]") return { textContent: JSON.stringify(legacyChart) };
    return null;
  };
  vm.runInNewContext(source, {
    window: {},
    document: {
      readyState: "complete",
      querySelectorAll: () => [root],
      createElement: () => new Element(),
      addEventListener() {},
    },
  });
  assert.equal(queried.includes("[data-fitsize-how]"), false);
});

test("storefront payload clears howToMeasure and preserves template identity", () => {
  const server = readFileSync(new URL("../app/models/storefront.server.js", import.meta.url), "utf8");
  const start = server.indexOf("export function buildPayload");
  const end = server.indexOf("\nconst chunks", start);
  const context = { PLANS: { BASIC: { customization: true } }, DEFAULT_STYLE: {} };
  vm.runInNewContext(server.slice(start, end).replace("export function", "function"), context);
  for (const template of TEMPLATES) {
    const payload = context.buildPayload(
      { ...templateToChart(template), howToMeasure: "Legacy notes" },
      {},
      "BASIC",
    );
    assert.equal(payload.templateKey, template.key);
    assert.equal(payload.category, template.category);
    assert.equal(payload.howToMeasure, "");
  }
});
