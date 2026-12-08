/* global process */

import { useEffect } from "react";
import { Link, useFetcher, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { getSettings, saveSettings } from "../models/settings.server";
import { resyncShop } from "../models/storefront.server";
import { validateSettingsInput } from "../utils/validation.server";
import { FONT_LABELS } from "../utils/style";
import { PLANS } from "../utils/plans";

export const loader = async ({ request }) => {
  const { shop, plan, pendingPlan, cancelAtEndOfCycle } = await getContext(request);
  const settings = await getSettings(shop);
  const editor = `https://${shop}/admin/themes/current/editor?context=apps&activateAppId=${process.env.SHOPIFY_API_KEY}/size_guide_embed`;
  return { shop, plan, pendingPlan, cancelAtEndOfCycle, settings, editor };
};

export const action = async ({ request }) => {
  const { admin, shop, plan } = await getContext(request);
  const { errors, data } = validateSettingsInput(await request.formData());
  if (errors.length) return { ok: false, errors };
  await saveSettings(shop, data);
  try {
    await resyncShop(admin, shop, plan);
  } catch (e) {
    return { ok: false, errors: [`Saved, but updating products failed: ${e.message}`] };
  }
  return { ok: true };
};

export default function Settings() {
  const { shop, plan, pendingPlan, cancelAtEndOfCycle, settings, editor } = useLoaderData();
  const fetcher = useFetcher();
  const saving = fetcher.state !== "idle";

  useEffect(() => {
    if (fetcher.data?.ok) shopify.toast.show("Settings saved");
  }, [fetcher.data]);

  const submit = (e) => {
    e.preventDefault();
    fetcher.submit(new FormData(e.currentTarget), { method: "post" });
  };

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">FitSize · Configuration</p>
            <h1 className="fs-page-title">Settings</h1>
            <p className="fs-page-subtitle">
              Configure storefront defaults, button appearance, and subscription billing for {shop}.
            </p>
          </div>
          <div className="fs-header-actions">
            <a href={editor} target="_blank" rel="noreferrer" className="fs-btn">
              Open Theme Editor
            </a>
          </div>
        </header>

        {fetcher.data?.errors?.length ? (
          <div className="fs-banner fs-banner--error" role="alert">
            {fetcher.data.errors.join(" ")}
          </div>
        ) : null}

        <div className="fs-grid-2" style={{ alignItems: "start" }}>
          <form onSubmit={submit} className="fs-card">
            <h2 className="fs-card-title">General &amp; Design Preferences</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label className="fs-field-label" htmlFor="fs-btn-text">Button Text</label>
                <input
                  id="fs-btn-text"
                  name="buttonText"
                  className="fs-input"
                  defaultValue={settings.buttonText}
                  maxLength={30}
                />
              </div>

              <div>
                <label className="fs-field-label" htmlFor="fs-primary-color">Button Color</label>
                <input
                  id="fs-primary-color"
                  type="color"
                  name="primaryColor"
                  className="fs-input"
                  style={{ height: 44, padding: 4 }}
                  defaultValue={settings.primaryColor}
                />
              </div>

              <div>
                <label className="fs-field-label" htmlFor="fs-default-unit">Default Measurement Unit</label>
                <select id="fs-default-unit" name="defaultUnit" className="fs-select" defaultValue={settings.defaultUnit}>
                  <option value="CM">Centimeters (CM)</option>
                  <option value="IN">Inches (IN)</option>
                </select>
              </div>

              <div>
                <label className="fs-field-label" htmlFor="fs-font-family">Popup Font</label>
                <select id="fs-font-family" name="fontFamily" className="fs-select" defaultValue={settings.fontFamily}>
                  {Object.entries(FONT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="fs-btn fs-btn--primary" disabled={saving}>
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <section className="fs-card fs-card--ivory">
              <h2 className="fs-card-title">Subscription &amp; Billing</h2>
              <p className="fs-muted" style={{ marginTop: 0 }}>
                Current plan: <strong style={{ color: "#9f252d" }}>{PLANS[plan].label}</strong>
                {PLANS[plan].price > 0 ? ` ($${PLANS[plan].price}/month)` : " (Free)"}
              </p>
              {cancelAtEndOfCycle ? (
                <p className="fs-muted" role="status">
                  Cancellation is scheduled for the end of the current billing cycle.
                </p>
              ) : pendingPlan ? (
                <p className="fs-muted" role="status">
                  Your plan will change to {PLANS[pendingPlan].label} at the end of the current billing cycle.
                </p>
              ) : null}
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
                {PLANS[plan].features.map((f) => (
                  <span key={f} style={{ fontSize: 13 }}>✓ {f}</span>
                ))}
              </div>
              <Link to="/app/pricing" className="fs-btn fs-btn--primary fs-btn--sm">
                {plan === "PRO" ? "Manage Plan" : "Upgrade Plan"}
              </Link>
            </section>

            <section className="fs-card">
              <h2 className="fs-card-title">Storefront Integration</h2>
              <p className="fs-muted" style={{ marginTop: 0 }}>
                In your Shopify Theme Editor, enable the <strong>FitSize floating button</strong> app embed, or add the <strong>Size Guide button</strong> block to your Product template.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a href={editor} target="_blank" rel="noreferrer" className="fs-btn fs-btn--sm">
                  Open Theme Editor
                </a>
              </div>
            </section>

            <section className="fs-card">
              <h2 className="fs-card-title">Account Information</h2>
              <p className="fs-muted" style={{ margin: 0 }}>
                Connected store: <strong>{shop}</strong>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
