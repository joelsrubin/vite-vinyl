export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ message: "Method not allowed." });
    return;
  }

  const segments = Array.isArray(req.query.path)
    ? req.query.path
    : req.query.path
      ? [req.query.path]
      : [];

  const target = new URL(
    `https://api.discogs.com/${segments.map(encodeURIComponent).join("/")}`,
  );

  for (const [key, value] of Object.entries(req.query)) {
    if (key === "path" || value == null) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      target.searchParams.append(key, String(item));
    }
  }

  const host =
    req.headers["x-forwarded-host"] ||
    req.headers.host ||
    "vite-vinyl-wheat.vercel.app";
  const proto = req.headers["x-forwarded-proto"] || "https";

  const upstream = await fetch(target, {
    headers: {
      Accept: "application/json",
      Authorization: req.headers.authorization ?? "",
      "User-Agent": `VinylCatalogue/1.0 +${proto}://${host}`,
    },
  });

  const body = await upstream.text();
  res.status(upstream.status);
  const contentType = upstream.headers.get("content-type");
  if (contentType) res.setHeader("Content-Type", contentType);
  res.send(body);
}
