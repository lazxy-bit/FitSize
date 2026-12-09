import type { LoaderFunctionArgs } from "react-router";
import { redirect, useLoaderData } from "react-router";

import { login } from "../../shopify.server";
import AtelierLogin from "../../components/AtelierLogin";
import { getEmbeddedLoginRedirect } from "../../utils/login-routing";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const appEntry = getEmbeddedLoginRedirect(request);
  if (appEntry) throw redirect(appEntry);

  return { showForm: Boolean(login) };
};

export default function Index() {
  const { showForm } = useLoaderData<typeof loader>();
  if (!showForm) return null;

  return <AtelierLogin />;
}
