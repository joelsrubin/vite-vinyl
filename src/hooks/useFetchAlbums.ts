import { useMemo } from "react";
import { useQueries, useQuery } from "react-query";

const SECRET = import.meta.env.VITE_API_KEY;
const PER_PAGE = 100;

type CollectionPage = {
  pagination: Pagination;
  releases: Release[];
};

async function fetchCollectionPage(
  userName: string,
  page: number,
): Promise<CollectionPage> {
  const url = new URL(
    `https://api.discogs.com/users/${encodeURIComponent(userName)}/collection/folders/0/releases`,
  );
  url.searchParams.set("per_page", String(PER_PAGE));
  url.searchParams.set("page", String(page));
  url.searchParams.set("token", SECRET);

  const response = await fetch(url.toString());
  const data = await response.json().catch(() => ({}));

  if (response.status === 429) {
    throw new Error(
      "Discogs rate limit reached. Wait a moment, then try again.",
    );
  }
  if (!response.ok || data.message) {
    throw new Error(
      data.message || "User does not exist or may have been deleted.",
    );
  }

  return data;
}

export function useFetchAlbums(userName: string | undefined) {
  const firstPage = useQuery({
    queryKey: ["collection", userName, 1],
    queryFn: () => fetchCollectionPage(userName ?? "", 1),
    enabled: Boolean(userName),
  });

  const pageCount = firstPage.data?.pagination.pages ?? 0;
  const remainingPages = useQueries(
    Array.from({ length: Math.max(pageCount - 1, 0) }, (_, index) => ({
      queryKey: ["collection", userName, index + 2],
      queryFn: () => fetchCollectionPage(userName ?? "", index + 2),
    })),
  );

  const pages = [firstPage, ...remainingPages];
  const isLoading = pages.some((page) => page.isLoading);
  const error = (pages.find((page) => page.error)?.error ?? null) as Error | null;
  const isSuccess = pages.length > 0 && pages.every((page) => page.isSuccess);
  const updatedAt = pages.map((page) => page.dataUpdatedAt).join("|");
  const albums = useMemo(() => {
    if (!isSuccess) return undefined;
    return pages.flatMap((page) => page.data?.releases ?? []);
  }, [isSuccess, updatedAt]);

  return { albums, isLoading, error };
}
