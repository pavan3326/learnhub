import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "@/components/ui/command";
import {
  BookOpen, Package, FileText, Route, ClipboardCheck,
  LayoutDashboard, Settings, Users, GraduationCap,
  Layers, Award, BarChart3,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

interface SearchResults {
  courses: Array<{ id: string; title: string }>;
  products: Array<{ productId: string; title: string }>;
  units: Array<{ unitId: string; title: string }>;
  paths: Array<{ pathId: string; title: string }>;
  assessments: Array<{ assessmentId: string; title: string }>;
}

const quickActions = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard", roles: ["learner"] },
  { label: "My Learning", icon: GraduationCap, href: "/my-learning", roles: ["learner"] },
  { label: "Catalog", icon: Package, href: "/catalog", roles: ["learner"] },
  { label: "Admin Dashboard", icon: LayoutDashboard, href: "/admin", roles: ["admin", "bu_admin"] },
  { label: "User Management", icon: Users, href: "/admin/users", roles: ["admin", "bu_admin"] },
  { label: "CMS Products", icon: Layers, href: "/cms/products", roles: ["admin", "author"] },
  { label: "Badges", icon: Award, href: "/admin/badges", roles: ["admin"] },
  { label: "Analytics", icon: BarChart3, href: "/admin/analytics", roles: ["admin", "bu_admin"] },
  { label: "Settings", icon: Settings, href: "/settings", roles: [] },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const { data: results } = useQuery<SearchResults>({
    queryKey: [`/api/search?q=${encodeURIComponent(query)}`],
    enabled: query.length >= 2,
  });

  const navigateTo = useCallback((href: string) => {
    setOpen(false);
    setQuery("");
    navigate(href);
  }, [navigate]);

  const userRoles = (user as any)?.accessContext?.systemRoles || [user?.role || "learner"];
  const filteredActions = quickActions.filter(
    (a) => a.roles.length === 0 || a.roles.some((r) => userRoles.includes(r))
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search products, units, or jump to a page..."
        value={query}
        onValueChange={setQuery}
        data-testid="command-palette-input"
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {query.length < 2 && (
          <CommandGroup heading="Quick Actions">
            {filteredActions.map((action) => (
              <CommandItem
                key={action.href}
                onSelect={() => navigateTo(action.href)}
                data-testid={`cmd-action-${action.label.toLowerCase().replace(/\s/g, "-")}`}
              >
                <action.icon className="mr-2 h-4 w-4" />
                {action.label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.products && results.products.length > 0 && (
          <CommandGroup heading="Products">
            {results.products.slice(0, 5).map((p: { productId: string; title: string }) => (
              <CommandItem key={p.productId} onSelect={() => navigateTo(`/learn/product/${p.productId}`)}>
                <Package className="mr-2 h-4 w-4" />
                {p.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.courses && results.courses.length > 0 && (
          <CommandGroup heading="Courses">
            {results.courses.slice(0, 3).map((c: { id: string; title: string }) => (
              <CommandItem key={c.id} onSelect={() => navigateTo(`/course/${c.id}`)}>
                <BookOpen className="mr-2 h-4 w-4" />
                {c.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.units && results.units.length > 0 && (
          <CommandGroup heading="Units">
            {results.units.slice(0, 5).map((u: { unitId: string; title: string }) => (
              <CommandItem key={u.unitId} onSelect={() => navigateTo(`/learn/units/${u.unitId}`)}>
                <FileText className="mr-2 h-4 w-4" />
                {u.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.paths && results.paths.length > 0 && (
          <CommandGroup heading="Learning Paths">
            {results.paths.slice(0, 3).map((p: { pathId: string; title: string }) => (
              <CommandItem key={p.pathId} onSelect={() => navigateTo(`/path/${p.pathId}`)}>
                <Route className="mr-2 h-4 w-4" />
                {p.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.assessments && results.assessments.length > 0 && (
          <CommandGroup heading="Assessments">
            {results.assessments.slice(0, 3).map((a: { assessmentId: string; title: string }) => (
              <CommandItem key={a.assessmentId} onSelect={() => navigateTo(`/learn/assessments/${a.assessmentId}/take`)}>
                <ClipboardCheck className="mr-2 h-4 w-4" />
                {a.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>

      <div className="border-t px-3 py-2 text-xs text-muted-foreground flex items-center justify-between">
        <span>Navigate with ↑↓ · Select with ↵</span>
        <CommandShortcut>Ctrl+K</CommandShortcut>
      </div>
    </CommandDialog>
  );
}
