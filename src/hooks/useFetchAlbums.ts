import { useMutation } from "react-query";

const SECRET = import.meta.env.VITE_API_KEY;

async function paginatedFetch(url: string): Promise<Release[]> {
  const response = await fetch(url);
  const data = await response.json();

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
        const pageResponse = await fetch(u);
        const pageData = await pageResponse.json();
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
  const URL = `https://api.discogs.com/users/${encodeURIComponent(userName)}/collection/folders/0/releases?per_page=100&token=${encodeURIComponent(SECRET)}`;
  return paginatedFetch(URL);
};

export const useFetchAlbums = () => {
  return useMutation(fetchAlbums);
};
