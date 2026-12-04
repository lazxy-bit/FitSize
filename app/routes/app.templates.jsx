import { Link, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { PLANS } from "../utils/plans";
import { TEMPLATES } from "../utils/templates";
import ChartTable from "../components/ChartTable";

export const loader = async ({ request }) => {
  const { plan } = await getContext(request);
  return { plan };
};

export default function Templates() {
  const { plan } = useLoaderData();
  const unlocked = PLANS[plan].allTemplates;

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">FitSize · Curated Presets</p>
            <h1 className="fs-page-title">Templates</h1>
            <p className="fs-page-subtitle">
              Start with an editorial size chart tailored to your garment category.
            </p>
          </div>
          <div className="fs-header-actions">
            <Link to="/app/charts/new" className="fs-btn fs-btn--primary">
              Start from Scratch
            </Link>
          </div>
        </header>

        {!unlocked ? (
          <div className="fs-banner">
            <span>
              <strong>Pro Templates:</strong> Kids, Bra, and Ring templates are included on the Basic and Pro plans.
            </span>
            <Link to="/app/pricing" className="fs-btn fs-btn--primary fs-btn--sm">
              View Plans
            </Link>
          </div>
        ) : null}

        <div className="fs-grid-2">
          {TEMPLATES.map((t) => {
            const locked = t.tier === "PRO" && !unlocked;
            return (
              <section key={t.key} className="fs-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="fs-toolbar">
                  <h2 className="fs-card-title" style={{ marginBottom: 0 }}>{t.name}</h2>
                  <span className={`fs-badge ${t.tier === "FREE" ? "fs-badge--active" : "fs-badge--pro"}`}>
                    {t.tier === "FREE" ? "Free" : "Pro"}
                  </span>
                </div>
                <p className="fs-muted" style={{ margin: 0 }}>{t.description}</p>
                <ChartTable columns={t.columns} rows={t.rows.slice(0, 3)} style={null} unit={t.unit} viewUnit={t.unit} />
                <div>
                  {locked ? (
                    <Link to="/app/pricing" className="fs-btn fs-btn--sm">
                      Upgrade to Use
                    </Link>
                  ) : (
                    <Link to={`/app/charts/new?template=${t.key}`} className="fs-btn fs-btn--primary fs-btn--sm">
                      Use Template
                    </Link>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
