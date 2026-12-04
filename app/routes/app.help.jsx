import { Link, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";

export const loader = async ({ request }) => {
  const { shop } = await getContext(request);
  const editor = `https://${shop}/admin/themes/current/editor?context=apps&activateAppId=${process.env.SHOPIFY_API_KEY}/size_guide_embed`;
  return { shop, editor };
};

export default function HelpSupport() {
  const { shop, editor } = useLoaderData();

  return (
    <div className="fs-page-wrap">
      <div className="fs-page-container">
        <header className="fs-page-header">
          <div>
            <p className="fs-eyebrow">FitSize · Concierge</p>
            <h1 className="fs-page-title">Help &amp; Support</h1>
            <p className="fs-page-subtitle">
              Storefront setup checklist and troubleshooting for {shop}.
            </p>
          </div>
          <div className="fs-header-actions">
            <a href={editor} target="_blank" rel="noreferrer" className="fs-btn fs-btn--primary">
              Open Theme Editor
            </a>
          </div>
        </header>

        <section className="fs-card fs-card--ivory">
          <h2 className="fs-card-title">Storefront Setup Checklist</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
            <div>1. Create a size chart and click <strong>Save &amp; Activate</strong>.</div>
            <div>
              2. Assign the active chart to one or more products in{" "}
              <Link to="/app/assignments" className="fs-link">Product Assignments</Link>.
            </div>
            <div>
              3. Enable the <strong>FitSize floating button</strong> app embed (or add the{" "}
              <strong>Size Guide button</strong> block on your Product template) in the Theme Editor.
            </div>
          </div>
        </section>

        <section className="fs-card">
          <h2 className="fs-card-title">Common Questions</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                Why isn&apos;t the Size Guide button showing on my product page?
              </div>
              <p className="fs-muted" style={{ margin: 0 }}>
                Confirm that the chart status is Active (not Draft), the product is assigned to that chart, and the FitSize app embed or product block is enabled and saved in your live theme.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                How do CM and IN unit conversions work?
              </div>
              <p className="fs-muted" style={{ margin: 0 }}>
                Columns marked as Measurement are automatically converted between centimeters and inches when shoppers toggle units on your storefront. Size label columns stay unchanged.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                What happens if I change or downgrade my plan?
              </div>
              <p className="fs-muted" style={{ margin: 0 }}>
                Plan limits are enforced on active charts. If a downgrade leaves you above your new plan&apos;s active limit, your oldest active charts remain active and the rest become drafts.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
