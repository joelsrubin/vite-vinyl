import { useMutation } from "react-query";

const SECRET = import.meta.env.VITE_API_KEY;

const DISCOGS_API = "/discogs";

async function authorizedFetch(url: string): Promise<Response> {
  return fetch(url, {
    headers: {
      Authorization: `Discogs token=${SECRET}`,
    },
  });
}

async function readJson(response: Response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Discogs returned a page instead of collection data.");
  }
}

async function paginatedFetch(url: string): Promise<Release[]> {
  const response = await authorizedFetch(url);
  const data = await readJson(response);

  if (!response.ok || data.message) {
    throw new Error(
      data.message || "User does not exist or may have been deleted.",
    );
  }

  let albums: Release[] = [...data.releases];
  if (data.pagination.pages > 10) {
    throw new Error("Too many pages to fetch.");
  }
  if (data.pagination.pages > 1) {
    let urls = [];

    for (let i = 1; i < data.pagination.pages; i++) {
      urls.push(`${url}&page=${i + 1}`);
    }

    await Promise.all(
      urls.map(async (u) => {
        const pageResponse = await authorizedFetch(u);
        const pageData = await readJson(pageResponse);
        if (!pageResponse.ok || pageData.message) {
          throw new Error(pageData.message || "Could not load the collection.");
        }
        albums.push(...pageData.releases);
      }),
    );
  }
  return albums;
}

const fetchAlbums = async (userName: string): Promise<Release[]> => {
  const URL = `${DISCOGS_API}/users/${encodeURIComponent(userName)}/collection/folders/0/releases?per_page=100`;
  const albums = await paginatedFetch(URL);
  return albums;
};

export const useFetchAlbums = () => {
  return useMutation(fetchAlbums);
};
