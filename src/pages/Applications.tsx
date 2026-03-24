import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplications } from "@/hooks/useApplications";
import { useAuth } from "@/hooks/useAuth";
import { ApplicationCard } from "@/components/application/ApplicationCard";
import { ApplicationFilters } from "@/components/application/ApplicationFilters";
import { useState } from "react";
import type { Division } from "@/types";

export function Applications() {
  const [divisionFilter, setDivisionFilter] = useState<Division | null>(null);
  const [search, setSearch] = useState("");
  const { user } = useAuth();
  const { data: applications, isLoading } = useApplications({
    division: divisionFilter,
  });

  const filtered = applications?.filter((app) => {
    if (search) {
      const q = search.toLowerCase();
      return (
        app.title.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Open Applications</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Browse what's available across ACM's divisions.
      </p>

      <ApplicationFilters
        selectedDivision={divisionFilter}
        onDivisionChange={setDivisionFilter}
        search={search}
        onSearchChange={setSearch}
        className="mt-6"
      />

      {isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : filtered && filtered.length > 0 ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((app) => (
            <ApplicationCard
              key={app.id}
              application={app}
              isManager={!!user && app.managers.includes(user.uid)}
            />
          ))}
        </div>
      ) : (
        <div className="mt-16 text-center">
          <p className="text-muted-foreground">
            No open applications right now. Check back soon!
          </p>
        </div>
      )}
    </PageContainer>
  );
}
