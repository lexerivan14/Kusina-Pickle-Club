"use client";

import { Fragment, useDeferredValue, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { fieldClass } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SearchItem = { id: string; text: string; node: ReactNode };

// Filters server-rendered rows as you type. Each item carries the text it is
// matched on; every word typed must appear in it, case and accents ignored.
// Escape or the X clears the search.
export function InstantSearch({
  label,
  placeholder,
  items,
  head,
  initial = "",
  param,
}: {
  label: string;
  placeholder?: string;
  items: SearchItem[];
  /** Table header row: present means the items are table rows. */
  head?: ReactNode;
  initial?: string;
  /** Query-string name: adds a Search button that also submits ?param= to the server. */
  param?: string;
}) {
  const [query, setQuery] = useState(initial);
  const deferred = useDeferredValue(query);
  const words = normalise(deferred).split(/\s+/).filter(Boolean);
  const shown = words.length
    ? items.filter((it) => words.every((w) => normalise(it.text).includes(w)))
    : items;
  const rows = shown.map((it) => <Fragment key={it.id}>{it.node}</Fragment>);

  return (
    <div>
      <form
        method="get"
        onSubmit={(e) => !param && e.preventDefault()}
        className="mb-3 flex max-w-lg gap-2"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label className="sr-only" htmlFor="instant-search">
            {label}
          </label>
          <input
            id="instant-search"
            name={param}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={placeholder}
            autoComplete="off"
            className={cn(
              fieldClass,
              "h-11 py-2 pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden",
            )}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear"
              className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {param && (
          <button
            type="submit"
            className={buttonVariants({ variant: "outline" })}
          >
            Search
          </button>
        )}
      </form>
      <p className="mb-4 text-[13px] text-muted-foreground" aria-live="polite">
        Showing <span className="tabular-nums">{shown.length}</span> of{" "}
        <span className="tabular-nums">{items.length}</span>
      </p>
      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border-strong/70 bg-card px-6 py-8 text-center text-[15px] text-muted-foreground">
          Nothing matches “{deferred}”.
        </p>
      ) : head ? (
        <Table>
          {head}
          <TableBody>{rows}</TableBody>
        </Table>
      ) : (
        <ul className="flex flex-col gap-3">{rows}</ul>
      )}
    </div>
  );
}

function normalise(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
