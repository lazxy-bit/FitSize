import { useEffect } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { getContext } from "../utils/context.server";
import { getSettings, saveSettings } from "../models/settings.server";
import { resyncShop } from "../models/storefront.server";
import { validateSettingsInput } from "../utils/validation.server";
import { FONT_LABELS } from "../utils/style";

export const loader = async ({ request }) => {
  const { shop } = await getContext(request);
  return { settings: await getSettings(shop) };
};

export const action = async ({ request }) => {
  const { admin, shop, plan } = await getContext(request);
  const { errors, data } = validateSettingsInput(await request.formData());
  if (errors.length) return { ok: false, errors };
  await saveSettings(shop, data);
  try { await resyncShop(admin, shop, plan); } catch (e) { return { ok: false, errors: [`Saved, but updating products failed: ${e.message}`] }; }
  return { ok: true };
};

export default function Settings() {
  const { settings } = useLoaderData();
  const fetcher = useFetcher();
  useEffect(() => { if (fetcher.data?.ok) shopify.toast.show("Settings saved"); }, [fetcher.data]);
  const submit = (e) => { e.preventDefault(); fetcher.submit(new FormData(e.currentTarget), { method: "post" }); };
  return (
    <s-page heading="Settings">
      <form onSubmit={submit}>
        <s-section heading="Size guide button &amp; popup">
          <s-stack gap="base">
            {fetcher.data?.errors?.length ? <s-banner tone="critical">{fetcher.data.errors.join(" ")}</s-banner> : null}
            <s-text-field name="buttonText" label="Button text" value={settings.buttonText} maxLength={30} />
            <s-color-field name="primaryColor" label="Button color" value={settings.primaryColor} />
            <s-select name="defaultUnit" label="Default measurement unit" value={settings.defaultUnit}>
              <s-option value="CM">Centimeters (CM)</s-option><s-option value="IN">Inches (IN)</s-option>
            </s-select>
            <s-select name="fontFamily" label="Popup font" value={settings.fontFamily}>
              {Object.entries(FONT_LABELS).map(([k, v]) => <s-option key={k} value={k}>{v}</s-option>)}
            </s-select>
            <s-button type="submit" variant="primary" loading={fetcher.state !== "idle" ? "true" : undefined}>Save settings</s-button>
          </s-stack>
        </s-section>
      </form>
      <s-section heading="Where the button appears">
        <s-paragraph>In your theme editor, enable the “FitSize floating button” app embed, or add the “Size Guide button” app block to your product page template to place it exactly where you want.</s-paragraph>
      </s-section>
    </s-page>
  );
}
