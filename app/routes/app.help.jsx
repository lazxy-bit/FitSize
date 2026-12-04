import { useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";

export const loader = async ({ request }) => {
  const { shop } = await getContext(request);
  const editor = `https://${shop}/admin/themes/current/editor?context=apps&activateAppId=${process.env.SHOPIFY_API_KEY}/size_guide_embed`;
  return { shop, editor };
};

export default function HelpSupport() {
  const { shop, editor } = useLoaderData();

  return (
    <s-page heading="Help &amp; Support">
      <s-button slot="primary-action" variant="primary" href={editor} target="_blank">
        Open theme editor
      </s-button>

      <s-section heading="Storefront setup checklist">
        <s-stack gap="base">
          <s-paragraph>
            FitSize displays a size guide button on product pages when all three steps below are complete for{" "}
            <s-text fontWeight="semibold">{shop}</s-text>:
          </s-paragraph>
          <s-stack gap="small-200">
            <s-text>1. Create a size chart and click <s-text fontWeight="semibold">Save &amp; activate</s-text>.</s-text>
            <s-text>2. Assign the active chart to one or more products in <s-link href="/app/assignments">Product Assignments</s-link>.</s-text>
            <s-text>3. Enable the <s-text fontWeight="semibold">FitSize floating button</s-text> app embed (or add the <s-text fontWeight="semibold">Size Guide button</s-text> block on your Product template) in the Theme Editor.</s-text>
          </s-stack>
        </s-stack>
      </s-section>

      <s-section heading="Common questions">
        <s-stack gap="base">
          <s-box padding="base" border="base" borderRadius="base">
            <s-stack gap="small-200">
              <s-heading>Why isn&apos;t the Size Guide button showing on my product page?</s-heading>
              <s-text color="subdued">
                Confirm that the chart status is Active (not Draft), the specific product is assigned to that chart, and the FitSize app embed or product block is enabled and saved in your live theme.
              </s-text>
            </s-stack>
          </s-box>
          <s-box padding="base" border="base" borderRadius="base">
            <s-stack gap="small-200">
              <s-heading>How do CM and IN unit conversions work?</s-heading>
              <s-text color="subdued">
                Columns marked as Measurement are automatically converted between centimeters and inches when shoppers toggle units on your storefront. Size label columns stay unchanged.
              </s-text>
            </s-stack>
          </s-box>
          <s-box padding="base" border="base" borderRadius="base">
            <s-stack gap="small-200">
              <s-heading>What happens if I change or downgrade my plan?</s-heading>
              <s-text color="subdued">
                Plan limits are enforced on active charts. If a downgrade leaves you above your new plan&apos;s active limit, your oldest active charts remain active and the rest become drafts.
              </s-text>
            </s-stack>
          </s-box>
        </s-stack>
      </s-section>

      <s-section heading="Quick links">
        <s-stack direction="inline" gap="base">
          <s-button href="/app">Overview</s-button>
          <s-button href="/app/charts">My Size Charts</s-button>
          <s-button href="/app/settings">Settings</s-button>
          <s-button href="/app/pricing">Pricing &amp; Plans</s-button>
        </s-stack>
      </s-section>
    </s-page>
  );
}
