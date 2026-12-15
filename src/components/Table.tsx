import { useEffect, useMemo, useRef, useState } from "react";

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

const SMALL_QUERY = "(max-width: 767px)";
const MID_QUERY = "(max-width: 1279px)";

type ViewportTier = "small" | "mid" | "large";

const columnWidths: Record<ViewportTier, Record<string, string>> = {
  small: {
    title: "55%",
    artists: "45%",
  },
  mid: {
    title: "40%",
    artists: "30%",
    genres: "30%",
  },
  large: {
    title: "28%",
    artists: "22%",
    year: "10%",
    genres: "20%",
    labels: "20%",
  },
};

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

function viewportTier(): ViewportTier {
  if (window.matchMedia(SMALL_QUERY).matches) return "small";
  if (window.matchMedia(MID_QUERY).matches) return "mid";
  return "large";
}

function useViewportTier() {
  const [tier, setTier] = useState(viewportTier);

  useEffect(() => {
    const small = window.matchMedia(SMALL_QUERY);
    const mid = window.matchMedia(MID_QUERY);
    const onChange = () => setTier(viewportTier());
    small.addEventListener("change", onChange);
    mid.addEventListener("change", onChange);
    setTier(viewportTier());
    return () => {
      small.removeEventListener("change", onChange);
      mid.removeEventListener("change", onChange);
    };
  }, []);

  return tier;
}

function columnVisibilityFor(tier: ViewportTier): VisibilityState {
  if (tier === "small") {
    return {
      year: false,
      genres: false,
      labels: false,
      styles: false,
    };
  }
  if (tier === "mid") {
    return {
      year: false,
      labels: false,
      styles: false,
    };
  }
  return {
    styles: false,
  };
}

const DOT_SIZE = 20;
const DOT_GAP = 4;

function PageDots({
  count,
  pageIndex,
  onSelect,
}: {
  count: number;
  pageIndex: number;
  onSelect: (index: number) => void;
}) {
  const frameRef = useRef<HTMLElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const style = getComputedStyle(frame);
      const inner =
        frame.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      setFrameWidth(Math.max(0, Math.floor(inner)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const contentWidth = count * DOT_SIZE + Math.max(0, count - 1) * DOT_GAP;
  const fits = frameWidth === 0 || contentWidth <= frameWidth;
  const activeCenter = pageIndex * (DOT_SIZE + DOT_GAP) + DOT_SIZE / 2;
  const shift = fits
    ? 0
    : Math.min(
        0,
        Math.max(frameWidth - contentWidth, frameWidth / 2 - activeCenter),
      );

  return (
    <nav
      ref={frameRef}
      aria-label="Pages"
      className="shrink-0 overflow-hidden px-4 py-3"
    >
      <div
        className={`flex gap-1 transition-transform duration-300 ${
          fits ? "justify-center" : ""
        }`}
        style={fits ? undefined : { transform: `translateX(${shift}px)` }}
      >
        {Array.from({ length: count }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Page ${index + 1}`}
            aria-current={index === pageIndex ? "true" : undefined}
            className="flex h-5 w-5 shrink-0 items-center justify-center"
            onClick={() => onSelect(index)}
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
      </div>
    </nav>
  );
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
  fill,
  rowHeight,
  tier,
}: {
  headerGroups: HeaderGroup<Album>[];
  rows: Row<Album>[];
  className: string;
  fill?: boolean;
  rowHeight?: number;
  tier?: ViewportTier;
}) {
  return (
    <table className={className}>
      {fill && (
        <colgroup>
          {headerGroups[0]?.headers.map((header) => (
            <col
              key={header.id}
              style={{
                width: columnWidths[tier ?? "large"][header.column.id] ?? "auto",
              }}
            />
          ))}
        </colgroup>
      )}
      <thead>
        {headerGroups.map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              return (
                <th
                  key={header.id}
                  colSpan={header.colSpan}
                  className="mr-5 whitespace-nowrap px-5 text-left"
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
          <tr
            key={row.id}
            className="odd:bg-slate-100"
            style={fill && rowHeight ? { height: rowHeight } : undefined}
          >
            {row.getVisibleCells().map((cell) => {
              const value = flexRender(
                cell.column.columnDef.cell,
                cell.getContext(),
              );
              return (
                <td
                  key={cell.id}
                  className={
                    fill
                      ? "relative overflow-hidden p-0 text-left"
                      : "break-words py-3 pl-5 pr-5 text-left"
                  }
                >
                  {fill ? (
                    <div className="absolute inset-0 flex items-center overflow-hidden px-5">
                      <span className="max-h-full min-w-0 overflow-hidden break-words">
                        {value}
                      </span>
                    </div>
                  ) : (
                    value
                  )}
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
  const tier = useViewportTier();
  const narrow = tier === "small";
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    () => columnVisibilityFor(viewportTier()),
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
    setColumnVisibility(columnVisibilityFor(tier));
  }, [tier]);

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
  const chartRef = useRef<HTMLDivElement>(null);
  const [rowHeight, setRowHeight] = useState(0);

  useEffect(() => {
    if (narrow) return;
    const chart = chartRef.current;
    if (!chart) return;
    const measure = () => {
      const headerHeight =
        chart.querySelector("thead")?.getBoundingClientRect().height ?? 0;
      const next = Math.floor(
        Math.max(0, chart.clientHeight - headerHeight) / pageSize,
      );
      setRowHeight((current) => (current === next ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(chart);
    return () => observer.disconnect();
  }, [narrow, pageSize, pages.length]);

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
    <div className="flex min-h-0 flex-1 flex-col">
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
        <div ref={chartRef} className="mt-4 min-h-0 flex-1 overflow-hidden">
          <AlbumTable
            headerGroups={headerGroups}
            rows={table.getRowModel().rows}
            className="w-full table-fixed font-mono"
            fill
            rowHeight={rowHeight}
            tier={tier}
          />
        </div>
      )}
      {narrow ? (
        <PageDots
          count={pages.length}
          pageIndex={pageIndex}
          onSelect={(index) => emblaApi?.scrollTo(index)}
        />
      ) : (
        <div className="flex shrink-0 items-center justify-evenly py-4">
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
