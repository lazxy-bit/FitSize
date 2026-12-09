import assert from "node:assert/strict";
import test from "node:test";
import { getAppEntryPath, getEmbeddedLoginRedirect } from "./login-routing.js";

for (const path of ["/", "/auth/login"]) {
  test(`${path}: embedded launches preserve all authentication parameters`, () => {
    for (const search of ["?embedded=1", "?host=encoded-host", "?shop=example.myshopify.com", "?id_token=session-token", "?shop=example.myshopify.com&host=encoded-host&embedded=1&id_token=session-token"]) {
      const request = new Request(`https://fitsize.example${path}${search}`);
      assert.equal(getEmbeddedLoginRedirect(request), `/app${search}`);
    }
  });

  test(`${path}: iframe requests without query parameters enter Shopify authentication`, () => {
    const request = new Request(`https://fitsize.example${path}`, { headers: { "sec-fetch-dest": "iframe" } });
    assert.equal(getEmbeddedLoginRedirect(request), "/app");
  });

  test(`${path}: standalone visitors can still use the login form`, () => {
    assert.equal(getEmbeddedLoginRedirect(new Request(`https://fitsize.example${path}`)), null);
    assert.equal(getEmbeddedLoginRedirect(new Request(`https://fitsize.example${path}?embedded=0`)), null);
  });
}

test("browser recovery stays on the app origin and ignores arbitrary redirect destinations", () => {
  assert.equal(getAppEntryPath("https://fitsize.example/auth/login?returnTo=https://other.example"), "/app?returnTo=https://other.example");
  assert.equal(getAppEntryPath("https://fitsize.example/"), "/app");
});
