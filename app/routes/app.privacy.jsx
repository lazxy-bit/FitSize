import { useEffect } from "react";
import { Link, useFetcher, useLoaderData } from "react-router";
import db from "../db.server";
import { getContext } from "../utils/context.server";

export const loader = async ({ request }) => {
  const { shop } = await getContext(request);
  const [chartsCount, assignmentsCount, analyticsCount] = await Promise.all([
    db.sizeChart.count({ where: { shop } }),
    db.chartAssignment.count({ where: { shop } }),
    db.analyticsEvent.count({ where: { shop } }),
  ]);
  return { shop, chartsCount, assignmentsCount, analyticsCount };
};

export const action = async ({ request }) => {
  const { shop } = await getContext(request);
  const form = await request.formData();
  if (form.get("intent") === "purge_analytics") {
    try {
      const deleted = await db.analyticsEvent.deleteMany({ where: { shop } });
      return { ok: true, message: `Cleared ${deleted.count} analytics events for ${shop}.` };
    } catch (e) {
      return { ok: false, error: e?.message || "Failed to clear analytics events." };
    }
  }
  return { ok: false, error: "Unknown action." };
};

export default function Privacy() {
  const { shop, chartsCount, assignmentsCount, analyticsCount } = useLoaderData();
  const fetcher = useFetcher();
  const busy = fetcher.state !== "idle";

  useEffect(() => {
    if (!fetcher.data) return;
    if (fetcher.data.ok) shopify.toast.show(fetcher.data.message);
    else if (fetcher.data.error) shopify.toast.show(fetcher.data.error, { isError: true });
  }, [fetcher.data]);

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">
              <Link to="/app/settings" className="fs-link" style={{ fontSize: 11, letterSpacing: "0.18em" }}>
                ← SETTINGS
              </Link>
            </p>
            <h1 className="fs-page-title">Privacy &amp; Data Protection</h1>
            <p className="fs-page-subtitle">
              GDPR, CCPA, and Shopify mandatory compliance overview for {shop}.
            </p>
          </div>
        </header>

        {fetcher.data?.error ? (
          <div className="fs-banner fs-banner--error" role="alert">
            {fetcher.data.error}
          </div>
        ) : null}

        {fetcher.data?.ok ? (
          <div className="fs-banner" role="status">
            {fetcher.data.message}
          </div>
        ) : null}

        <div className="fs-grid-3">
          <section className="fs-card">
            <div className="fs-eyebrow" style={{ color: "#6d6356" }}>Stored Size Charts</div>
            <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 36, fontWeight: 600 }}>
              {chartsCount}
            </div>
          </section>
          <section className="fs-card">
            <div className="fs-eyebrow" style={{ color: "#6d6356" }}>Product Assignments</div>
            <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 36, fontWeight: 600 }}>
              {assignmentsCount}
            </div>
          </section>
          <section className="fs-card">
            <div className="fs-eyebrow" style={{ color: "#6d6356" }}>Anonymous View Events</div>
            <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 36, fontWeight: 600 }}>
              {analyticsCount}
            </div>
          </section>
        </div>

        <div className="fs-grid-2">
          <section className="fs-card">
            <h2 className="fs-card-title">Data Collection &amp; Usage</h2>
            <p className="fs-muted" style={{ marginTop: 0 }}>
              FitSize stores only the merchant configuration needed to render size charts: shop domain,
              size chart tables, product assignment IDs, and anonymous storefront view/recommendation counts.
            </p>
            <p className="fs-muted" style={{ marginBottom: 0 }}>
              <strong>No customer personal data</strong> (names, emails, addresses, or order details) is
              collected or stored by FitSize.
            </p>
          </section>

          <section className="fs-card">
            <h2 className="fs-card-title">Data Storage &amp; Protection</h2>
            <p className="fs-muted" style={{ marginTop: 0 }}>
              All app data is stored in encrypted PostgreSQL databases over TLS. Storefront charts are
              synced to Shopify&apos;s app-owned product metafield (<code>$app:fitsize.chart</code>) and
              never shared with third-party advertisers.
            </p>
            <p className="fs-muted" style={{ marginBottom: 0 }}>
              Analytics events older than 90 days are automatically purged.
            </p>
          </section>
        </div>

        <section className="fs-card fs-card--ivory">
          <h2 className="fs-card-title">Shopify Mandatory Compliance Webhooks</h2>
          <p className="fs-muted" style={{ marginTop: 0 }}>
            All three mandatory GDPR/privacy webhooks are active at <code>/webhooks/compliance</code> with
            Shopify HMAC signature verification:
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, marginBottom: 16 }}>
            <span>✓ <code>customers/data_request</code> — Verified &amp; handled (no customer PII stored).</span>
            <span>✓ <code>customers/redact</code> — Verified &amp; handled (no customer PII stored).</span>
            <span>✓ <code>shop/redact</code> — Verified; deletes all shop charts, assignments, settings, analytics, and sessions.</span>
          </div>
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="purge_analytics" />
            <button
              type="submit"
              className="fs-btn fs-btn--danger fs-btn--sm"
              disabled={busy || analyticsCount === 0}
            >
              {busy ? "Clearing..." : "Clear Stored Analytics Events"}
            </button>
          </fetcher.Form>
        </section>
      </div>
    </div>
  );
}
