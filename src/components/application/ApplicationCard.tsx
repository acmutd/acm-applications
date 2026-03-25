import { Link } from "react-router-dom";
import {
  Card,
  CardAccentBar,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DIVISION_LABELS, type Application, type Division } from "@/types";
import { Calendar, Settings, CheckCircle } from "lucide-react";

interface ApplicationCardProps {
  application: Application;
  isManager?: boolean;
  hasApplied?: boolean;
}

function getDeadlineText(closeDate: Application["closeDate"]): string {
  const date = closeDate?.toDate?.();
  if (!date) return "";

  const now = new Date();
  const diff = date.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  if (days <= 7) return `${days} days left`;
  return `Closes ${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export function ApplicationCard({ application, isManager, hasApplied }: ApplicationCardProps) {
  const deadlineText = getDeadlineText(application.closeDate);

  return (
    <Card className="flex flex-col">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge division={application.division as Division}>
            {DIVISION_LABELS[application.division]}
          </Badge>
          {deadlineText && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {deadlineText}
            </span>
          )}
        </div>
        <CardTitle>{application.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pt-1">
        <CardDescription className="line-clamp-3">
          {application.description}
        </CardDescription>
      </CardContent>
      <CardFooter className="gap-2">
        {isManager ? (
          <Button asChild size="sm">
            <Link to={`/manage/${application.id}`}>
              <Settings className="mr-1 h-3 w-3" />
              Manage
            </Link>
          </Button>
        ) : hasApplied ? (
          <Button variant="secondary" size="sm" disabled>
            <CheckCircle className="mr-1 h-3 w-3" />
            Applied
          </Button>
        ) : (
          <>
            <Button asChild variant="secondary" size="sm">
              <Link to={`/applications/${application.id}`}>View Details</Link>
            </Button>
            <Button asChild size="sm">
              <Link to={`/apply/${application.id}`}>Apply</Link>
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
