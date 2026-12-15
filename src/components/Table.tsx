import { useMemo, useState } from "react";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";
import { isMobile } from "react-device-detect";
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

const optionsObj = isMobile
  ? {
      Year: false,
      Genres: false,
      Labels: false,
      Styles: false,
    }
  : {};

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

export function MyTable({ items }: { items: Release[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState(
    optionsObj as VisibilityState,
  );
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

  if (items.length === 0) {
    return (
      <div className="flex justify-center content-center items-center min-h-screen">
        <h1 className="text-lg font-mono">No albums found!</h1>
      </div>
    );
  }

  return (
    <>
      <table className="font-mono place-items-center m-auto mt-10 ">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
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
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="odd:bg-slate-100">
              {row.getVisibleCells().map((cell) => {
                return (
                  <td key={cell.id} className="pl-5 text-left py-5 pr-5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="justify-evenly content-center items-center flex mt-5 mb-5">
        <button
          className="border rounded p-5"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          {"<"}
        </button>
        <button
          className="border rounded p-5"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          {">"}
        </button>
      </div>
    </>
  );
}
