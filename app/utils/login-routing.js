export function getAppEntryPath(url) {
  return `/app${new URL(url).search}`;
}

export function getEmbeddedLoginRedirect(request) {
  const url = new URL(request.url);
  const params = url.searchParams;
  const isAppEntry = params.get("embedded") === "1" ||
    params.get("host") || params.get("shop") || params.get("id_token") ||
    request.headers.get("sec-fetch-dest") === "iframe";
  return isAppEntry ? getAppEntryPath(request.url) : null;
}
