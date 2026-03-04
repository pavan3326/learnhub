import { useLocation } from "wouter";
import { Home, BookOpen, Search, Award, GraduationCap } from "lucide-react";

const navItems = [
  { href: "/learn/dashboard", label: "Home", icon: Home },
  { href: "/my-learning", label: "Learning", icon: BookOpen },
  { href: "/search", label: "Search", icon: Search },
  { href: "/paths", label: "Paths", icon: GraduationCap },
  { href: "/certificates", label: "Certs", icon: Award },
];

export function MobileBottomNav() {
  const [location, navigate] = useLocation();

  const isActive = (href: string) => {
    if (href === "/learn/dashboard") return location === "/" || location === "/learn/dashboard";
    return location.startsWith(href);
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-t border-border"
      role="navigation"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-14">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <button
              key={item.href}
              onClick={() => navigate(item.href)}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-xs transition-colors ${
                active
                  ? "text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
            >
              <Icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
