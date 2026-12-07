import { useState } from "react";
import { Link, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { canUseTemplate } from "../utils/plans";
import { TEMPLATES } from "../utils/templates";
import ChartTable from "../components/ChartTable";

const TEMPLATE_FILTERS = [
  { key: "ALL", label: "All Templates" },
  { key: "MENS", label: "Men's Clothing" },
  { key: "WOMENS", label: "Women's Clothing" },
  { key: "SHOES", label: "Shoes" },
  { key: "KIDS", label: "Kids (Basic)" },
  { key: "BRA", label: "Bra (Basic)" },
  { key: "RING", label: "Ring (Basic)" },
  { key: "PETS", label: "Pets & Animals (Pro)" },
];

export const loader = async ({ request }) => {
  const { plan } = await getContext(request);
  return { plan };
};

export default function Templates() {
  const { plan } = useLoaderData();
  const [filter, setFilter] = useState("ALL");
  const visible = filter === "ALL" ? TEMPLATES : TEMPLATES.filter((t) => t.category === filter);

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">FitSize · Curated Presets</p>
            <h1 className="fs-page-title">Templates</h1>
            <p className="fs-page-subtitle">
              Start with an editorial size chart tailored to clothing, footwear, accessories, or pets.
            </p>
          </div>
          <div className="fs-header-actions">
            <Link to="/app/charts/new" className="fs-btn fs-btn--primary">
              Custom Chart
            </Link>
          </div>
        </header>

        {plan !== "PRO" ? (
          <div className="fs-banner">
            <span>
              <strong>Plan Templates:</strong> Kids, Bra, and Ring require Basic or Pro. Pets &amp; Animals templates require Pro.
            </span>
            <Link to="/app/pricing" className="fs-btn fs-btn--primary fs-btn--sm">
              View Plans
            </Link>
          </div>
        ) : null}

        <div className="fs-filter-pills" role="group" aria-label="Filter templates by category">
          {TEMPLATE_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`fs-pill ${filter === f.key ? "fs-pill--active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="fs-grid-2">
          {visible.map((t) => {
            const locked = !canUseTemplate(plan, t);
            const tierLabel = t.tier === "FREE" ? "Free" : t.tier === "BASIC" ? "Basic" : "Pro";
            return (
              <section key={t.key} className="fs-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="fs-toolbar">
                  <h2 className="fs-card-title" style={{ marginBottom: 0 }}>{t.name}</h2>
                  <span className={`fs-badge ${t.tier === "FREE" ? "fs-badge--active" : "fs-badge--pro"}`}>
                    {tierLabel}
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
