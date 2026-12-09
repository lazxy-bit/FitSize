/* global process */

import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { authenticate } from "../shopify.server";
import {
  DatabaseErrorFallback,
  isDatabaseConnectionError,
} from "../components/DatabaseErrorFallback";
import "../styles/atelier-admin.css";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return {
    apiKey: process.env.SHOPIFY_API_KEY || "",
  };
};

export default function App() {
  const { apiKey } = useLoaderData();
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
      <Outlet />
    </AppProvider>
  );
}

// Shopify needs React Router to catch thrown responses so it can add the right headers.
export function ErrorBoundary() {
  const error = useRouteError();
  if (!(error instanceof Response) && isDatabaseConnectionError(error)) {
    return <DatabaseErrorFallback />;
  }
  return boundary.error(error);
}
export const headers = (headersArgs) => boundary.headers(headersArgs);
