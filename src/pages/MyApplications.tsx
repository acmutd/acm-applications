import { Link } from "react-router-dom";
import { PageContainer } from "@/components/layout/page-container";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMySubmissions } from "@/hooks/useSubmissions";
import { DIVISION_LABELS, type Division, type SubmissionStatus } from "@/types";
import { Calendar, Eye } from "lucide-react";

const statusStyles: Record<SubmissionStatus, string> = {
  submitted: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
  under_review: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
  accepted: "border-green-500/30 bg-green-500/10 text-green-400",
  rejected: "border-red-500/30 bg-red-500/10 text-red-400",
};

const statusLabels: Record<SubmissionStatus, string> = {
  submitted: "Under Review",
  under_review: "Under Review",
  accepted: "Accepted",
  rejected: "Rejected",
};

export function MyApplications() {
  usePageTitle("My Applications");
  const { data: submissions, isLoading } = useMySubmissions();

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">My Applications</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Track the status of everything you've applied to.
      </p>

      {isLoading ? (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : submissions && submissions.length > 0 ? (
        <div className="mt-6 space-y-4">
          {submissions.map((sub) => {
            const submittedDate = sub.submittedAt?.toDate?.();
            return (
              <Card key={sub.id}>
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge division={sub.applicationDivision as Division}>
                        {DIVISION_LABELS[sub.applicationDivision]}
                      </Badge>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] ${statusStyles[sub.status]}`}
                      >
                        {statusLabels[sub.status]}
                      </span>
                    </div>
                    {submittedDate && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {submittedDate.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    )}
                  </div>
                  <CardTitle>{sub.applicationTitle}</CardTitle>
                </CardHeader>
                <CardFooter>
                  <Button asChild variant="secondary" size="sm">
                    <Link to={`/my-applications/${sub.id}`}>
                      <Eye className="mr-1 h-3 w-3" />
                      View Answers
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="mt-16 text-center">
          <p className="text-muted-foreground">
            You haven't applied to anything yet.
          </p>
          <Button asChild variant="secondary" className="mt-4">
            <Link to="/applications">Browse Open Applications</Link>
          </Button>
        </div>
      )}
    </PageContainer>
  );
}
