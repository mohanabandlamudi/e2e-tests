"use client";

import React from "react";
import { Search, X, ChevronDown, Loader2 } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

// ---- Types ----

export type PaginatedResponse<T> = {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export type SearchableSelectProps<TItem> = {
  /** Current selected value (the raw key, e.g. zoneName) */
  value: string;
  /** Called with the raw key when the user picks an item */
  onValueChange: (value: string) => void;

  /** Placeholder shown in the trigger when nothing is selected */
  placeholder?: string;
  /** Placeholder inside the search input */
  searchPlaceholder?: string;
  /** Text shown when the list is empty */
  emptyText?: string;
  /** Debounce delay for search (ms) */
  debounceMs?: number;

  /** Infinite query hook — same signature as mobile */
  useInfiniteQueryHook: (
    params: { search?: string; limit?: number },
    enabled?: boolean
  ) => UseInfiniteQueryResult<InfiniteData<PaginatedResponse<TItem>>, Error>;

  /** How to extract the unique key from an item */
  getOptionValue: (item: TItem) => string;
  /** How to build the human-readable label shown in both trigger and list */
  getOptionLabel: (item: TItem) => string;

  disabled?: boolean;
  /** Extra CSS classes for the trigger button */
  className?: string;
};

// ---- Component ----

export function SearchableSelect<TItem>({
  value,
  onValueChange,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyText = "No results found.",
  debounceMs = 300,
  useInfiniteQueryHook,
  getOptionValue,
  getOptionLabel,
  disabled = false,
  className,
}: SearchableSelectProps<TItem>) {
  const [open, setOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const debouncedQuery = useDebounce(searchQuery, debounceMs);

  // Stores the formatted label for the currently selected value.
  // Persists across renders so the trigger always shows the right label.
  const [resolvedLabel, setResolvedLabel] = React.useState<string>("");

  // Clear resolved label whenever the external value changes
  // (e.g. parent resets the selection or a different user is loaded).
  const prevValueRef = React.useRef(value);
  React.useEffect(() => {
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setResolvedLabel("");
    }
  }, [value]);

  // When closed: if we have a value but no resolved label yet, search by the
  // raw zone name so the API returns that specific timezone and we can resolve
  // its formatted label. Once resolved, revert to "" so the full list loads.
  // When open: use whatever the user typed.
  const apiQuery = open ? debouncedQuery : resolvedLabel ? "" : value;

  // Refs for click-outside and infinite scroll sentinel
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const sentinelRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  // Always fetch so the selected item's label can be resolved from the list
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useInfiniteQueryHook(
    { search: apiQuery || undefined, limit: 20 },
    true
  );

  const items = React.useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);

  // Resolve the label from whatever items are currently fetched
  React.useEffect(() => {
    if (value && !resolvedLabel) {
      const found = items.find((item) => getOptionValue(item) === value);
      if (found) {
        setResolvedLabel(getOptionLabel(found));
      }
    } else if (!value) {
      setResolvedLabel("");
    }
  }, [value, items, resolvedLabel, getOptionValue, getOptionLabel]);

  const displayLabel = resolvedLabel || value || "";

  // --- Open / Close ---
  const openDropdown = () => {
    if (disabled) return;
    setOpen(true);
    setSearchQuery("");
    // Focus search input on next tick
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const closeDropdown = React.useCallback(() => {
    setOpen(false);
    setSearchQuery("");
  }, []);

  // Click-outside
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeDropdown();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, closeDropdown]);

  // Escape key
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDropdown();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, closeDropdown]);

  // Infinite scroll sentinel
  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 1.0, root: listRef.current }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, open]);

  const handleSelect = (item: TItem) => {
    // Store the label immediately so the trigger updates right away
    // without waiting for the next fetch to resolve it.
    setResolvedLabel(getOptionLabel(item));
    onValueChange(getOptionValue(item));
    closeDropdown();
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      {/* ---- Trigger ---- */}
      <button
        type="button"
        onClick={openDropdown}
        disabled={disabled}
        className={cn(
          "flex h-9 min-w-[200px] max-w-[280px] items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:opacity-50",
          open && "ring-1 ring-ring",
          className
        )}
      >
        <span className={cn("truncate text-left", !displayLabel && "text-muted-foreground")}>
          {displayLabel || placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {/* ---- Dropdown ---- */}
      {open && (
        <div
          className={cn(
            "absolute right-0 z-50 mt-1 w-[360px] rounded-md border border-border bg-popover shadow-lg",
            "animate-in fade-in-0 zoom-in-95"
          )}
        >
          {/* Search bar */}
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Results list */}
          <div ref={listRef} className="max-h-[260px] overflow-y-auto overscroll-contain py-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : items.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>
            ) : (
              <>
                {items.map((item) => {
                  const itemValue = getOptionValue(item);
                  const itemLabel = getOptionLabel(item);
                  const isSelected = itemValue === value;

                  return (
                    <button
                      key={itemValue}
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={cn(
                        "flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors",
                        isSelected
                          ? "bg-primary/10 font-medium text-primary"
                          : "hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <span className="truncate">{itemLabel}</span>
                      {isSelected && <span className="ml-2 shrink-0 text-primary">✓</span>}
                    </button>
                  );
                })}

                {/* Infinite scroll sentinel */}
                <div ref={sentinelRef} className="h-1" />

                {isFetchingNextPage && (
                  <div className="flex justify-center py-2">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
