import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { deleteFromDrive } from "@/lib/drive";
import { useAuth } from "@/hooks/useAuth";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useApplication } from "@/hooks/useApplications";
import { useSubmissions } from "@/hooks/useSubmissions";
import { DIVISION_LABELS, type Division, type SubmissionStatus } from "@/types";
import { ArrowLeft, Calendar, User, Trash2, Loader2 } from "lucide-react";

const statusLabels: Record<SubmissionStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  accepted: "Accepted",
  rejected: "Rejected",
};

const statusStyles: Record<SubmissionStatus, string> = {
  submitted: "border-border text-muted-foreground",
  under_review: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
  accepted: "border-green-500/30 bg-green-500/10 text-green-400",
  rejected: "border-red-500/30 bg-red-500/10 text-red-400",
};

export function ViewSubmissions() {
  const { id } = useParams<{ id: string }>();
  const { getGoogleAccessToken } = useAuth();
  const { data: application, isLoading: appLoading } = useApplication(id!);
  const { data: submissions, isLoading: subsLoading } = useSubmissions(id!);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  if (appLoading || subsLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-64 rounded-xl" />
      </PageContainer>
    );
  }

  if (!application) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Application Not Found</h1>
      </PageContainer>
    );
  }

  const hasFileQuestions = application.questions.some(
    (q) => q.type === "file_upload",
  );
  const isClosed = application.status === "closed" || application.status === "archived";

  async function handleClearStorage() {
    if (!submissions) return;
    setClearing(true);
    try {
      const token = await getGoogleAccessToken();

      // Collect all Drive file IDs from submission answers
      const fileUrls: string[] = [];
      for (const sub of submissions) {
        for (const answer of sub.answers) {
          if (answer.fileUrl && answer.fileUrl.includes("drive.google.com")) {
            // Extract file ID from Drive URL
            const match = answer.fileUrl.match(/\/d\/([^/]+)/);
            if (match) fileUrls.push(match[1]);
          }
        }
      }

      await Promise.all(fileUrls.map((fileId) => deleteFromDrive(fileId, token)));
      setCleared(true);
    } catch (err) {
      console.error("Error clearing storage:", err);
    } finally {
      setClearing(false);
      setClearConfirmOpen(false);
    }
  }

  function filterByStatus(status: SubmissionStatus | "all") {
    if (!submissions) return [];
    if (status === "all") return submissions;
    return submissions.filter((s) => s.status === status);
  }

  return (
    <PageContainer>
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/manage">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Link>
      </Button>

      <div className="flex items-center gap-2">
        <Badge division={application.division as Division}>
          {DIVISION_LABELS[application.division]}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {submissions?.length || 0} submission
          {(submissions?.length || 0) !== 1 && "s"}
        </span>
      </div>
      <h1 className="mt-2 text-2xl font-semibold">{application.title}</h1>

      {/* Clear storage — only for closed apps with file upload questions */}
      {isClosed && hasFileQuestions && (
        <div className="mt-4 flex items-center gap-3 rounded-md border border-border px-4 py-3">
          <div className="flex-1">
            <p className="text-sm font-medium">Uploaded Files</p>
            <p className="text-xs text-muted-foreground">
              {cleared
                ? "All uploaded files have been deleted."
                : "This application is closed. You can clear uploaded files to free up storage."}
            </p>
          </div>
          {!cleared && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setClearConfirmOpen(true)}
            >
              <Trash2 className="mr-1 h-3 w-3" />
              Clear Files
            </Button>
          )}
        </div>
      )}

      <Dialog open={clearConfirmOpen} onOpenChange={setClearConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear all uploaded files?</DialogTitle>
            <DialogDescription>
              This will permanently delete all files uploaded by applicants for
              this application. Download links in submissions will stop working.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setClearConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleClearStorage}
              disabled={clearing}
            >
              {clearing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete All Files
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="all" className="mt-6">
        <TabsList>
          <TabsTrigger value="all">All ({submissions?.length || 0})</TabsTrigger>
          <TabsTrigger value="submitted">
            New ({filterByStatus("submitted").length})
          </TabsTrigger>
          <TabsTrigger value="under_review">Reviewing ({filterByStatus("under_review").length})</TabsTrigger>
          <TabsTrigger value="accepted">Accepted ({filterByStatus("accepted").length})</TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({filterByStatus("rejected").length})</TabsTrigger>
        </TabsList>

        {(
          ["all", "submitted", "under_review", "accepted", "rejected"] as const
        ).map((tab) => (
          <TabsContent key={tab} value={tab}>
            {filterByStatus(tab).length === 0 ? (
              <p className="mt-8 text-center text-muted-foreground">
                No submissions{tab !== "all" ? ` with status "${statusLabels[tab as SubmissionStatus]}"` : ""}.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {filterByStatus(tab).map((sub) => {
                  const date = sub.submittedAt?.toDate?.();
                  return (
                    <Card key={sub.id}>
                      <CardHeader className="flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                          <User className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <CardTitle className="text-sm">
                              {sub.userName}
                            </CardTitle>
                            <p className="text-xs text-muted-foreground">
                              {sub.userEmail}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] ${statusStyles[sub.status]}`}
                        >
                          {statusLabels[sub.status]}
                        </span>
                      </CardHeader>
                      <CardContent className="flex items-center justify-between">
                        {date && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {date.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        )}
                        <Button asChild size="sm">
                          <Link
                            to={`/manage/${id}/submissions/${sub.id}`}
                          >
                            Review
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </PageContainer>
  );
}
