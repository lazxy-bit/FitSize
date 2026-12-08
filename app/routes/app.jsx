/* global process */

import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { authenticate } from "../shopify.server";
import { getPartnerApiConfigurationError } from "../utils/billing.server";
import "../styles/atelier-admin.css";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return {
    apiKey: process.env.SHOPIFY_API_KEY || "",
    billingConfigurationError: getPartnerApiConfigurationError(),
  };
};

export default function App() {
  const { apiKey, billingConfigurationError } = useLoaderData();
  return (
    <AppProvider embedded apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Overview</s-link>
        <s-link href="/app/charts">My Size Charts</s-link>
        <s-link href="/app/templates">Templates</s-link>
        <s-link href="/app/charts/new">Create Size Chart</s-link>
        <s-link href="/app/assignments">Product Assignments</s-link>
        <s-link href="/app/settings">Settings</s-link>
        <s-link href="/app/pricing">Pricing &amp; Plans</s-link>
      </s-app-nav>
      {billingConfigurationError ? (
        <div
          role="alert"
          style={{
            margin: "16px",
            padding: "12px 16px",
            border: "1px solid #d5a500",
            borderRadius: 6,
            background: "#fff8db",
            color: "#4a3900",
            fontSize: 14,
          }}
        >
          {billingConfigurationError} Until configured, FitSize uses the Free
          plan without changing your stored plan or chart statuses.
        </div>
      ) : null}
      <Outlet />
    </AppProvider>
  );
}

// Shopify needs React Router to catch thrown responses so it can add the right headers.
export function ErrorBoundary() { return boundary.error(useRouteError()); }
export const headers = (headersArgs) => boundary.headers(headersArgs);