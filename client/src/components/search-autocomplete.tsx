import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Search, BookOpen, Package, FileText, Route, ClipboardCheck, Loader2 } from "lucide-react";

interface SearchResults {
  courses: Array<{ id: string; title: string; description: string | null; category: string | null }>;
  products: Array<{ productId: string; title: string; shortDescription: string | null }>;
  units: Array<{ unitId: string; title: string; summary: string | null }>;
  paths: Array<{ pathId: string; title: string; description: string | null }>;
  assessments: Array<{ assessmentId: string; title: string; description: string | null }>;
}

export function SearchAutocomplete() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [, navigate] = useLocation();

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        setDebouncedQuery(query.trim());
      } else {
        setDebouncedQuery("");
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: results, isFetching } = useQuery<SearchResults>({
    queryKey: [`/api/search?q=${encodeURIComponent(debouncedQuery)}`],
    enabled: debouncedQuery.length >= 2,
  });

  // Build flat list of results for keyboard nav
  const flatResults = useCallback(() => {
    if (!results) return [];
    const items: Array<{ type: string; id: string; title: string; href: string; icon: typeof BookOpen }> = [];
    results.products?.slice(0, 3).forEach((p: any) =>
      items.push({ type: "Product", id: p.productId, title: p.title, href: `/learn/product/${p.productId}`, icon: Package })
    );
    results.courses?.slice(0, 3).forEach((c: any) =>
      items.push({ type: "Course", id: c.id, title: c.title, href: `/course/${c.id}`, icon: BookOpen })
    );
    results.units?.slice(0, 3).forEach((u: any) =>
      items.push({ type: "Unit", id: u.unitId, title: u.title, href: `/learn/units/${u.unitId}`, icon: FileText })
    );
    results.paths?.slice(0, 2).forEach((p: any) =>
      items.push({ type: "Path", id: p.pathId, title: p.title, href: `/path/${p.pathId}`, icon: Route })
    );
    results.assessments?.slice(0, 2).forEach((a: any) =>
      items.push({ type: "Assessment", id: a.assessmentId, title: a.title, href: `/learn/assessments/${a.assessmentId}/take`, icon: ClipboardCheck })
    );
    return items;
  }, [results]);

  const items = flatResults();

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navigateTo = (href: string) => {
    setIsOpen(false);
    setQuery("");
    setDebouncedQuery("");
    navigate(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && items[selectedIndex]) {
        navigateTo(items[selectedIndex].href);
      } else if (query.trim().length >= 2) {
        navigateTo(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = isOpen && debouncedQuery.length >= 2;

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
      <Input
        ref={inputRef}
        placeholder="Search courses, lessons..."
        className="pl-9 w-64 bg-white text-slate-950 dark:bg-slate-900 dark:text-slate-50"
        data-testid="input-global-search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          setSelectedIndex(-1);
        }}
        onFocus={() => {
          if (debouncedQuery.length >= 2) setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={showDropdown}
        aria-haspopup="listbox"
        aria-label="Search courses and content"
        autoComplete="off"
      />

      {showDropdown && (
        <div
          className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden"
          role="listbox"
        >
          {isFetching ? (
            <div className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Searching...
            </div>
          ) : items.length === 0 ? (
            <div className="p-3 text-sm text-muted-foreground text-center">
              No results for "{debouncedQuery}"
            </div>
          ) : (
            <>
              {items.map((item, index) => {
                const Icon = item.icon;
                return (
                  <button
                    key={`${item.type}-${item.id}`}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left hover:bg-accent transition-colors ${
                      index === selectedIndex ? "bg-accent" : ""
                    }`}
                    onClick={() => navigateTo(item.href)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    role="option"
                    aria-selected={index === selectedIndex}
                  >
                    <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="truncate flex-1">{item.title}</span>
                    <span className="text-xs text-muted-foreground flex-shrink-0">{item.type}</span>
                  </button>
                );
              })}
              <button
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left border-t hover:bg-accent transition-colors ${
                  selectedIndex === items.length ? "bg-accent" : ""
                }`}
                onClick={() => navigateTo(`/search?q=${encodeURIComponent(debouncedQuery)}`)}
              >
                <Search className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="text-primary font-medium">View all results for "{debouncedQuery}"</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
