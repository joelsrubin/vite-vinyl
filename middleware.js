export const config = {
  matcher: "/discogs/:path*",
};

export default function middleware(request) {
  const incoming = new URL(request.url);
  const target = new URL(
    `${incoming.pathname.replace(/^\/discogs/, "")}${incoming.search}`,
    "https://api.discogs.com",
  );

  return fetch(target, {
    headers: {
      Accept: "application/json",
      Authorization: request.headers.get("authorization") ?? "",
      "User-Agent": `VinylCatalogue/1.0 +${incoming.origin}`,
    },
  });
}
