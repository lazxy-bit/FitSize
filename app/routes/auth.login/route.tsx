import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { redirect, useActionData, useLoaderData } from "react-router";

import { login } from "../../shopify.server";
import { loginErrorMessage } from "./error.server";
import AtelierLogin from "../../components/AtelierLogin";
import { getEmbeddedLoginRedirect } from "../../utils/login-routing";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const appEntry = getEmbeddedLoginRedirect(request);
  if (appEntry) throw redirect(appEntry);
  const errors = loginErrorMessage(await login(request));

  return { errors };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const errors = loginErrorMessage(await login(request));

  return {
    errors,
  };
};

export default function Auth() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const { errors } = actionData || loaderData;

  return <AtelierLogin error={errors?.shop} />;
}
