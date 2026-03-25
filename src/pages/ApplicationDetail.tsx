import { useParams, Link } from "react-router-dom";
import { PageContainer } from "@/components/layout/page-container";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAccentBar,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplication } from "@/hooks/useApplications";
import { useAuth } from "@/hooks/useAuth";
import {
  DIVISION_LABELS,
  QUESTION_TYPE_LABELS,
  type Division,
} from "@/types";
import { Calendar, HelpCircle } from "lucide-react";

export function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: application, isLoading } = useApplication(id!);
  const { user } = useAuth();
  usePageTitle(application?.title);

  if (isLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-48 w-full rounded-xl" />
      </PageContainer>
    );
  }

  if (!application) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Application Not Found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This application doesn't exist or has been removed.
        </p>
        <Button asChild variant="secondary" className="mt-6">
          <Link to="/applications">Browse Applications</Link>
        </Button>
      </PageContainer>
    );
  }

  const isClosed = application.status === "closed" || application.status === "archived";
  const closeDate = application.closeDate?.toDate?.();
  const closeDateStr = closeDate
    ? closeDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <PageContainer>
      <div className="mx-auto max-w-2xl">
        <CardAccentBar division={application.division as Division} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge division={application.division as Division}>
            {DIVISION_LABELS[application.division]}
          </Badge>
          {isClosed && <Badge variant="outline">Closed</Badge>}
        </div>

        <h1 className="mt-4 text-3xl font-semibold">{application.title}</h1>
        <p className="mt-3 text-muted-foreground">{application.description}</p>

        {closeDateStr && (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {isClosed
              ? `Closed on ${closeDateStr}`
              : `Applications close ${closeDateStr}`}
          </div>
        )}

        {/* Question preview */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <HelpCircle className="h-4 w-4 text-muted-foreground" />
              Questions ({application.questions.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {application.questions
                .sort((a, b) => a.order - b.order)
                .map((q, i) => (
                  <li key={q.id} className="flex gap-3 text-sm">
                    <span className="text-muted-foreground">{i + 1}.</span>
                    <div>
                      <p>
                        {q.text}
                        {q.required && (
                          <span className="ml-1 text-destructive">*</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {QUESTION_TYPE_LABELS[q.type]}
                      </p>
                    </div>
                  </li>
                ))}
            </ol>
          </CardContent>
        </Card>

        {/* CTA */}
        {!isClosed && (
          <div className="mt-8 flex justify-center">
            {user ? (
              <Button asChild size="lg">
                <Link to={`/apply/${application.id}`}>Apply Now</Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link to={`/login?returnTo=/apply/${application.id}`}>
                  Sign in to Apply
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
