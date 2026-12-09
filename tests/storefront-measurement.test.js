import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { TEMPLATES, blankChart, templateToChart } from "../app/utils/templates.js";

const source = readFileSync(new URL("../extensions/fitsize-size-guide/assets/fitsize.js", import.meta.url), "utf8");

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

function render(chart) {
  const root = new Element();
  const how = new Element();
  root.querySelector = (selector) => {
    if (selector === "[data-fitsize-data]") return { textContent: JSON.stringify(chart) };
    if (selector === "[data-fitsize-how]") return how;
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
  const grid = how.children[0];
  return {
    hidden: how.hidden,
    svg: grid.children[1].innerHTML,
    instructions: grid.children[2].children.map((item) => item.children[1].textContent),
  };
}

for (const template of TEMPLATES) {
  test(`${template.key}: matching diagram and saved instructions, including existing assignments`, () => {
    const chart = templateToChart(template);
    const current = render(chart);
    const legacy = { ...chart };
    delete legacy.category;
    delete legacy.templateKey;
    assert.equal(current.hidden, false);
    assert.deepEqual(current.instructions, template.howToMeasure.split("\n"));
    assert.equal(render(legacy).svg, current.svg);
    if (template.key !== "mens") {
      assert.notEqual(current.svg, render(templateToChart(TEMPLATES[0])).svg);
    }
  });
}

test("all nine templates have distinct diagrams", () => {
  assert.equal(new Set(TEMPLATES.map((template) => render(templateToChart(template)).svg)).size, TEMPLATES.length);
});

test("custom instructions are preserved; empty instructions hide the section", () => {
  const chart = templateToChart(TEMPLATES.find((template) => template.key === "ring"));
  chart.howToMeasure = "Use our ring sizer.\nDo not tighten it.";
  assert.deepEqual(render(chart).instructions, chart.howToMeasure.split("\n"));
  chart.howToMeasure = "  \n ";
  assert.equal(render(chart).hidden, true);
  assert.deepEqual(render(chart).instructions, []);
});

test("custom and accessory charts use a neutral measuring diagram", () => {
  const custom = { ...blankChart(), howToMeasure: "Measure your item." };
  const neutral = render(custom).svg;
  assert.equal(render({ ...custom, category: "ACCESSORIES" }).svg, neutral);
  assert.equal(render({ ...custom, category: "PETS" }).svg, neutral);
  assert.notEqual(neutral, render(templateToChart(TEMPLATES[0])).svg);
  const ringColumns = TEMPLATES.find((template) => template.key === "ring").columns;
  assert.equal(render({ ...custom, columns: ringColumns }).svg, neutral);
});

test("category supplies the diagram for charts without a template", () => {
  for (const category of ["MENS", "WOMENS", "SHOES", "KIDS", "BRA", "RING"]) {
    const chart = templateToChart(TEMPLATES.find((template) => template.category === category));
    assert.equal(render({ ...chart, templateKey: null }).svg, render(chart).svg);
  }
});

test("storefront payload includes template identity and preserves measurement text", () => {
  const server = readFileSync(new URL("../app/models/storefront.server.js", import.meta.url), "utf8");
  const start = server.indexOf("export function buildPayload");
  const end = server.indexOf("\nconst chunks", start);
  const context = { PLANS: { BASIC: { customization: true } }, DEFAULT_STYLE: {} };
  vm.runInNewContext(server.slice(start, end).replace("export function", "function"), context);
  for (const template of TEMPLATES) {
    const payload = context.buildPayload(templateToChart(template), {}, "BASIC");
    assert.equal(payload.templateKey, template.key);
    assert.equal(payload.category, template.category);
    assert.equal(payload.howToMeasure, template.howToMeasure);
  }
});
