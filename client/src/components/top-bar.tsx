import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { SearchAutocomplete } from "./search-autocomplete";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TopBarProps {
  title?: string;
  showSearch?: boolean;
}

export function TopBar({ title, showSearch = true }: TopBarProps) {
  return (
    <header className="flex items-center justify-between gap-4 p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <SidebarTrigger data-testid="button-sidebar-toggle" className="flex-shrink-0" aria-label="Toggle sidebar" />
        {title && (
          <h1 className="text-lg sm:text-xl font-semibold text-foreground truncate" data-testid="page-title">
            {title}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {showSearch && <SearchAutocomplete />}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications" aria-label="Notifications">
              <Bell className="h-5 w-5" />
              <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs">
                3
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Notifications</h3>
            </div>
            <DropdownMenuItem className="flex flex-col items-start gap-1 p-4">
              <span className="font-medium">New course assigned</span>
              <span className="text-sm text-muted-foreground">Introduction to Data Science is now available</span>
              <span className="text-xs text-muted-foreground">2 hours ago</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex flex-col items-start gap-1 p-4">
              <span className="font-medium">Course due soon</span>
              <span className="text-sm text-muted-foreground">Project Management Basics is due in 3 days</span>
              <span className="text-xs text-muted-foreground">1 day ago</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex flex-col items-start gap-1 p-4">
              <span className="font-medium">Achievement unlocked</span>
              <span className="text-sm text-muted-foreground">You completed your first module!</span>
              <span className="text-xs text-muted-foreground">3 days ago</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ThemeToggle />
      </div>
    </header>
  );
}
