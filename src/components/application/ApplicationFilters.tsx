import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { DIVISION_LABELS, DIVISIONS, type Division } from "@/types";
import { divisionGradientMap } from "@/components/ui/card";
import { Search } from "lucide-react";

interface ApplicationFiltersProps {
  selectedDivision: Division | null;
  onDivisionChange: (d: Division | null) => void;
  search: string;
  onSearchChange: (s: string) => void;
  className?: string;
}

export function ApplicationFilters({
  selectedDivision,
  onDivisionChange,
  search,
  onSearchChange,
  className,
}: ApplicationFiltersProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {/* Division pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onDivisionChange(null)}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium transition",
            selectedDivision === null
              ? "bg-foreground text-background"
              : "border border-border text-muted-foreground hover:text-foreground",
          )}
        >
          All
        </button>
        {DIVISIONS.map((d) => (
          <button
            key={d}
            onClick={() => onDivisionChange(d)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition",
              selectedDivision === d
                ? cn(divisionGradientMap[d], "text-white [text-shadow:_-1px_-1px_0_rgb(0_0_0_/_50%),_1px_-1px_0_rgb(0_0_0_/_50%),_-1px_1px_0_rgb(0_0_0_/_50%),_1px_1px_0_rgb(0_0_0_/_50%)]")
                : "border border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {DIVISION_LABELS[d]}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search applications..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
    </div>
  );
}
