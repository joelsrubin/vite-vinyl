import { useEffect, useMemo, useState } from "react";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  HeaderGroup,
  Row,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";
import useEmblaCarousel from "embla-carousel-react";
import { omittedBasicInformation } from "../constants";
import { finalFormat, formatRows } from "../utils";

type Album = {
  artists: string;
  genres: string;
  labels: string;
  styles: string;
  title: string;
  year: number;
};

const NARROW_QUERY = "(max-width: 767px)";

const columns: ColumnDef<Album>[] = [
  {
    header: "Title",
    cell: (info) => info.getValue(),
    accessorKey: "title",
  },
  {
    header: "Artists",
    accessorKey: "artists",
  },
  {
    header: "Year",
    accessorKey: "year",
  },
  {
    header: "Genres",
    accessorKey: "genres",
  },
  {
    header: "Labels",
    accessorKey: "labels",
  },
  {
    header: "Styles",
    accessorKey: "styles",
  },
];

function useNarrowViewport() {
  const [narrow, setNarrow] = useState(
    () => window.matchMedia(NARROW_QUERY).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(NARROW_QUERY);
    const onChange = () => setNarrow(media.matches);
    media.addEventListener("change", onChange);
    setNarrow(media.matches);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return narrow;
}

function narrowColumnVisibility(narrow: boolean): VisibilityState {
  if (!narrow) return {};
  return {
    year: false,
    genres: false,
    labels: false,
    styles: false,
  };
}

function toRows(items: Release[]): Album[] {
  const rows = items.map((album) => {
    const row: Record<string, unknown> = {};
    Object.keys(album.basic_information)
      .filter((header) => !omittedBasicInformation.includes(header))
      .forEach((header) => {
        row[header] = album.basic_information[header as keyof Basicinformation];
      });
    return row;
  });
  return finalFormat(formatRows(rows));
}

function AlbumTable({
  headerGroups,
  rows,
  className,
}: {
  headerGroups: HeaderGroup<Album>[];
  rows: Row<Album>[];
  className: string;
}) {
  return (
    <table className={className}>
      <thead>
        {headerGroups.map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              return (
                <th
                  key={header.id}
                  colSpan={header.colSpan}
                  className="px-5 text-left mr-5"
                >
                  {header.isPlaceholder ? null : (
                    <div
                      {...{
                        className: header.column.getCanSort()
                          ? "cursor-pointer select-none"
                          : "",
                        onClick: header.column.getToggleSortingHandler(),
                      }}
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      {{
                        asc: " 🔼",
                        desc: " 🔽",
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  )}
                </th>
              );
            })}
          </tr>
        ))}
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="odd:bg-slate-100">
            {row.getVisibleCells().map((cell) => {
              return (
                <td key={cell.id} className="break-words py-3 pl-5 pr-5 text-left md:py-5">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MyTable({ items }: { items: Release[] }) {
  const narrow = useNarrowViewport();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    () => narrowColumnVisibility(window.matchMedia(NARROW_QUERY).matches),
  );
  const emblaOptions = useMemo(
    () => ({
      align: "start" as const,
      containScroll: "trimSnaps" as const,
      active: narrow,
    }),
    [narrow],
  );
  const [emblaRef, emblaApi] = useEmblaCarousel(emblaOptions);
  const data = useMemo(() => toRows(items), [items]);
  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
    },
    onColumnVisibilityChange: setColumnVisibility,
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const sortedRows = table.getPrePaginationRowModel().rows;
  const pages: Row<Album>[][] = [];
  for (let index = 0; index < sortedRows.length; index += pageSize) {
    pages.push(sortedRows.slice(index, index + pageSize));
  }

  useEffect(() => {
    setColumnVisibility(narrowColumnVisibility(narrow));
  }, [narrow]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      table.setPageIndex(emblaApi.selectedScrollSnap());
    };
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, table]);

  useEffect(() => {
    if (!emblaApi || !narrow) return;
    emblaApi.reInit();
  }, [emblaApi, narrow, pages.length]);

  useEffect(() => {
    if (!emblaApi || !narrow) return;
    const lastPage = Math.max(pages.length - 1, 0);
    const index = Math.min(pageIndex, lastPage);
    if (emblaApi.selectedScrollSnap() !== index) {
      emblaApi.scrollTo(index, true);
    }
  }, [emblaApi, narrow, pageIndex, pages.length]);

  if (items.length === 0) {
    return (
      <div className="flex justify-center content-center items-center min-h-screen">
        <h1 className="text-lg font-mono">No albums found!</h1>
      </div>
    );
  }

  const headerGroups = table.getHeaderGroups();

  function showPage(direction: "previous" | "next") {
    if (narrow && emblaApi) {
      if (direction === "previous") emblaApi.scrollPrev();
      else emblaApi.scrollNext();
      return;
    }
    if (direction === "previous") table.previousPage();
    else table.nextPage();
  }

  return (
    <div className={narrow ? "flex min-h-0 flex-1 flex-col" : undefined}>
      {narrow ? (
        <div className="mt-4 min-h-0 flex-1 overflow-hidden" ref={emblaRef}>
          <div className="flex h-full">
            {pages.map((pageRows, index) => (
              <div
                className="h-full min-w-0 flex-[0_0_100%] overflow-y-auto overscroll-y-contain"
                key={index}
                aria-roledescription="slide"
                aria-label={`Page ${index + 1} of ${pages.length}`}
              >
                <AlbumTable
                  headerGroups={headerGroups}
                  rows={pageRows}
                  className="w-full table-fixed font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <AlbumTable
          headerGroups={headerGroups}
          rows={table.getRowModel().rows}
          className="font-mono place-items-center m-auto mt-10"
        />
      )}
      {narrow ? (
        <nav
          aria-label="Pages"
          className="flex shrink-0 items-center justify-center gap-1 overflow-x-auto px-4 py-3"
        >
          {pages.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Page ${index + 1}`}
              aria-current={index === pageIndex ? "true" : undefined}
              className="flex h-5 w-5 shrink-0 items-center justify-center"
              onClick={() => emblaApi?.scrollTo(index)}
            >
              <span
                className={`block rounded-full ${
                  index === pageIndex
                    ? "h-2.5 w-2.5 bg-green-200"
                    : "h-2 w-2 bg-gray-300"
                }`}
              />
            </button>
          ))}
        </nav>
      ) : (
        <div className="justify-evenly content-center items-center flex mt-5 mb-5">
          <button
            className="border rounded p-5"
            onClick={() => showPage("previous")}
            disabled={!table.getCanPreviousPage()}
          >
            {"<"}
          </button>
          <button
            className="border rounded p-5"
            onClick={() => showPage("next")}
            disabled={!table.getCanNextPage()}
          >
            {">"}
          </button>
        </div>
      )}
    </div>
  );
}
