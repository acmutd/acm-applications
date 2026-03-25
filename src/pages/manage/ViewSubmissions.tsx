import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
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
import {
  ArrowLeft,
  Calendar,
  User,
  Trash2,
  Loader2,
  Download,
  CheckCircle,
  XCircle,
  Mail,
} from "lucide-react";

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
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: application, isLoading: appLoading } = useApplication(id!);
  const { data: submissions, isLoading: subsLoading } = useSubmissions(id!);
  usePageTitle(
    application ? `Submissions — ${application.title}` : "Submissions",
  );
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<"accepted" | "rejected" | null>(
    null,
  );
  const [bulkProcessing, setBulkProcessing] = useState(false);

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
  const isClosed =
    application.status === "closed" || application.status === "archived";
  const sortedQuestions = [...application.questions].sort(
    (a, b) => a.order - b.order,
  );

  async function handleClearStorage() {
    if (!submissions) return;
    setClearing(true);
    try {
      const fileIds: string[] = [];
      for (const sub of submissions) {
        for (const answer of sub.answers) {
          if (answer.fileUrl?.includes("drive.google.com")) {
            const match = answer.fileUrl.match(/\/d\/([^/]+)/);
            if (match) fileIds.push(match[1]);
          }
        }
      }

      if (fileIds.length > 0) {
        await fetch("/api/drive-delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileIds }),
        });
      }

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

  function toggleSelect(subId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(subId)) next.delete(subId);
      else next.add(subId);
      return next;
    });
  }

  function toggleSelectAll(subs: typeof submissions) {
    if (!subs) return;
    const allSelected = subs.every((s) => selected.has(s.id));
    if (allSelected) {
      setSelected((prev) => {
        const next = new Set(prev);
        subs.forEach((s) => next.delete(s.id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        subs.forEach((s) => next.add(s.id));
        return next;
      });
    }
  }

  async function handleBulkAction() {
    if (!bulkAction || !user || selected.size === 0) return;
    setBulkProcessing(true);
    try {
      const promises = [...selected].map((subId) =>
        updateDoc(doc(db, "submissions", subId), {
          status: bulkAction,
          reviewedBy: user.uid,
          reviewedAt: serverTimestamp(),
        }),
      );
      await Promise.all(promises);
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
      setSelected(new Set());
      setBulkAction(null);
    } catch (err) {
      console.error("Bulk action error:", err);
    } finally {
      setBulkProcessing(false);
    }
  }

  function exportCSV() {
    if (!submissions || !application) return;

    const headers = [
      "Name",
      "Email",
      "Status",
      "Submitted",
      ...sortedQuestions
        .filter((q) => q.type !== "text_section")
        .map((q) => q.text),
    ];

    const rows = submissions.map((sub) => {
      const date = sub.submittedAt?.toDate?.();
      return [
        sub.userName,
        sub.userEmail,
        statusLabels[sub.status],
        date ? date.toISOString() : "",
        ...sortedQuestions
          .filter((q) => q.type !== "text_section")
          .map((q) => {
            const answer = sub.answers.find((a) => a.questionId === q.id);
            if (!answer) return "";
            if (q.type === "checkbox") {
              try {
                return (JSON.parse(answer.value) as string[]).join("; ");
              } catch {
                return answer.value;
              }
            }
            if (q.type === "file_upload" && answer.fileUrl) {
              return answer.fileUrl;
            }
            return answer.value;
          }),
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${application.title.replace(/[^a-z0-9]/gi, "_")}_submissions.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <PageContainer>
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/manage">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Link>
      </Button>

      <div className="flex items-center justify-between">
        <div>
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
        </div>
        {submissions && submissions.length > 0 && (
          <div className="flex gap-2">
            {filterByStatus("rejected").length > 0 && (
              <Button asChild variant="secondary" size="sm">
                <Link to={`/manage/${id}/rejections`}>
                  <Mail className="mr-1 h-3 w-3" />
                  Send Rejections
                </Link>
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={exportCSV}>
              <Download className="mr-1 h-3 w-3" />
              Export CSV
            </Button>
          </div>
        )}
      </div>

      {/* Clear storage */}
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

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-md border border-border bg-secondary/50 px-4 py-3">
          <span className="text-sm font-medium">
            {selected.size} selected
          </span>
          <div className="ml-auto flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setBulkAction("accepted")}
            >
              <CheckCircle className="mr-1 h-3 w-3 text-green-400" />
              Accept
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setBulkAction("rejected")}
            >
              <XCircle className="mr-1 h-3 w-3 text-red-400" />
              Reject
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Dialogs */}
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
            <Button
              variant="secondary"
              onClick={() => setClearConfirmOpen(false)}
            >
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

      <Dialog
        open={bulkAction !== null}
        onOpenChange={(open) => !open && setBulkAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {bulkAction === "accepted" ? "Accept" : "Reject"} {selected.size}{" "}
              submission{selected.size !== 1 && "s"}?
            </DialogTitle>
            <DialogDescription>
              This will update the status of all selected submissions.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setBulkAction(null)}>
              Cancel
            </Button>
            <Button onClick={handleBulkAction} disabled={bulkProcessing}>
              {bulkProcessing && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="all" className="mt-6">
        <TabsList>
          <TabsTrigger value="all">
            All ({submissions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="submitted">
            New ({filterByStatus("submitted").length})
          </TabsTrigger>
          <TabsTrigger value="under_review">
            Reviewing ({filterByStatus("under_review").length})
          </TabsTrigger>
          <TabsTrigger value="accepted">
            Accepted ({filterByStatus("accepted").length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({filterByStatus("rejected").length})
          </TabsTrigger>
        </TabsList>

        {(
          [
            "all",
            "submitted",
            "under_review",
            "accepted",
            "rejected",
          ] as const
        ).map((tab) => {
          const tabSubs = filterByStatus(tab);
          return (
            <TabsContent key={tab} value={tab}>
              {tabSubs.length === 0 ? (
                <p className="mt-8 text-center text-muted-foreground">
                  No submissions
                  {tab !== "all"
                    ? ` with status "${statusLabels[tab as SubmissionStatus]}"`
                    : ""}
                  .
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {/* Select all */}
                  <label className="flex cursor-pointer items-center gap-2 px-1 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={tabSubs.every((s) => selected.has(s.id))}
                      onChange={() => toggleSelectAll(tabSubs)}
                      className="accent-foreground"
                    />
                    Select all
                  </label>

                  {tabSubs.map((sub) => {
                    const date = sub.submittedAt?.toDate?.();
                    const isSelected = selected.has(sub.id);
                    return (
                      <Card
                        key={sub.id}
                        className={
                          isSelected ? "ring-1 ring-foreground/20" : ""
                        }
                      >
                        <CardHeader className="flex-row items-center justify-between">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(sub.id)}
                              className="accent-foreground"
                            />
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
          );
        })}
      </Tabs>
    </PageContainer>
  );
}
