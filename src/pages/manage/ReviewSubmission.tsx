import { useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApplication } from "@/hooks/useApplications";
import { useSubmission, useUpdateSubmissionStatus, useAddComment } from "@/hooks/useSubmissions";
import { useAuth } from "@/hooks/useAuth";
import {
  QUESTION_TYPE_LABELS,
  type SubmissionStatus,
} from "@/types";
import { ArrowLeft, ExternalLink, FileDown, Loader2, User, Send } from "lucide-react";

const statusLabels: Record<SubmissionStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  accepted: "Accepted",
  rejected: "Rejected",
};

export function ReviewSubmission() {
  const { id, subId } = useParams<{ id: string; subId: string }>();
  const { user } = useAuth();
  const { data: application, isLoading: appLoading } = useApplication(id!);
  const { data: submission, isLoading: subLoading } = useSubmission(subId!);
  usePageTitle(submission ? `Review — ${submission.userName}` : "Review Submission");
  const updateStatus = useUpdateSubmissionStatus();
  const addComment = useAddComment();
  const [status, setStatus] = useState<SubmissionStatus | "">("");
  const [commentText, setCommentText] = useState("");
  const questionRefs = useRef<(HTMLDivElement | null)[]>([]);

  if (appLoading || subLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-96 rounded-xl" />
      </PageContainer>
    );
  }

  if (!application || !submission) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Submission Not Found</h1>
      </PageContainer>
    );
  }

  const sortedQuestions = [...application.questions].sort(
    (a, b) => a.order - b.order,
  );

  function scrollToQuestion(idx: number) {
    questionRefs.current[idx]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  async function handleSave() {
    if (!status || !user || !submission) return;
    await updateStatus.mutateAsync({
      submissionId: submission.id,
      status,
      reviewedBy: user.uid,
    });
  }

  async function handleAddComment() {
    if (!commentText.trim() || !user || !submission) return;
    await addComment.mutateAsync({
      submissionId: submission.id,
      authorUid: user.uid,
      authorName: user.displayName ?? user.email ?? "Manager",
      text: commentText.trim(),
    });
    setCommentText("");
  }

  return (
    <PageContainer>
      <div className="relative flex gap-8">
        {/* Floating question nav — desktop */}
        <aside className="hidden w-48 shrink-0 lg:block">
          <div className="sticky top-24 space-y-1">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Questions
            </p>
            {sortedQuestions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => scrollToQuestion(i)}
                className="block w-full truncate rounded-md px-2 py-1.5 text-left text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              >
                {i + 1}. {q.text || "Untitled"}
              </button>
            ))}
            <Separator className="my-3" />
            <button
              onClick={() =>
                document
                  .getElementById("review-decision")
                  ?.scrollIntoView({ behavior: "smooth", block: "center" })
              }
              className="block w-full truncate rounded-md px-2 py-1.5 text-left text-xs text-muted-foreground transition hover:text-foreground"
            >
              Review Decision
            </button>
          </div>
        </aside>

        {/* Mobile question nav — horizontal scroll */}
        <div className="sticky top-16 z-20 -mx-6 mb-4 overflow-x-auto border-b border-border bg-background/95 px-6 py-2 backdrop-blur lg:hidden">
          <div className="flex gap-1">
            {sortedQuestions.map((_, i) => (
              <button
                key={i}
                onClick={() => scrollToQuestion(i)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          <Button asChild variant="ghost" size="sm" className="mb-4">
            <Link to={`/manage/${id}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Submissions
            </Link>
          </Button>

          {/* Applicant info */}
          <Card>
            <CardHeader className="flex-row items-center gap-3">
              <User className="h-8 w-8 text-muted-foreground" />
              <div>
                <CardTitle>{submission.userName}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {submission.userEmail}
                </p>
              </div>
            </CardHeader>
          </Card>

          {/* Answers */}
          <div className="mt-6 space-y-6">
            {sortedQuestions.map((question, i) => {
              const answer = submission.answers.find(
                (a) => a.questionId === question.id,
              );
              return (
                <div
                  key={question.id}
                  ref={(el) => { questionRefs.current[i] = el; }}
                  id={`question-${i}`}
                >
                  <p className="text-xs text-muted-foreground">
                    Question {i + 1} &middot;{" "}
                    {QUESTION_TYPE_LABELS[question.type]}
                  </p>
                  <p className="mt-1 font-medium">{question.text}</p>
                  <div className="mt-2">
                    {question.type === "text_section" ? (
                      <p className="text-sm italic text-muted-foreground">
                        (Info section — no response)
                      </p>
                    ) : !answer || !answer.value ? (
                      <p className="text-sm italic text-muted-foreground">
                        No answer provided
                      </p>
                    ) : question.type === "checkbox" ? (
                      <ul className="list-inside list-disc space-y-0.5 text-sm">
                        {(() => {
                          try {
                            const items = JSON.parse(answer.value);
                            return (items as string[]).map((item: string) => (
                              <li key={item}>{item}</li>
                            ));
                          } catch {
                            return <li>{answer.value}</li>;
                          }
                        })()}
                      </ul>
                    ) : question.type === "link" ? (
                      <a
                        href={answer.value.match(/^https?:\/\//) ? answer.value : `https://${answer.value}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-foreground underline transition hover:text-muted-foreground"
                      >
                        {answer.value}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : question.type === "file_upload" && answer.fileUrl ? (
                      <a
                        href={answer.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm transition hover:bg-secondary"
                      >
                        <FileDown className="h-4 w-4" />
                        {answer.value || "Download file"}
                      </a>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">{answer.value}</p>
                    )}
                  </div>
                  {i < sortedQuestions.length - 1 && (
                    <Separator className="mt-6" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Comments */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="text-sm">Manager Comments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {submission.comments && submission.comments.length > 0 ? (
                <div className="space-y-3">
                  {submission.comments.map((c, i) => (
                    <div key={i} className="rounded-md bg-secondary/50 px-3 py-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium">{c.authorName}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.createdAt?.toDate?.()?.toLocaleString() ?? ""}
                        </p>
                      </div>
                      <p className="mt-1 text-sm whitespace-pre-wrap">{c.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No comments yet. Add one to discuss this submission with other managers.
                </p>
              )}

              <div className="flex gap-2">
                <Textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  rows={2}
                  className="flex-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.metaKey) handleAddComment();
                  }}
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="shrink-0 self-end"
                  onClick={handleAddComment}
                  disabled={!commentText.trim() || addComment.isPending}
                >
                  {addComment.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Review actions */}
          <Card className="mt-4" id="review-decision">
            <CardHeader>
              <CardTitle className="text-sm">Review Decision</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={status || submission.status}
                  onValueChange={(v) => setStatus(v as SubmissionStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(statusLabels)
                      .filter(([key]) => key !== "submitted")
                      .map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {submission.reviewedBy && (
                <p className="text-xs text-muted-foreground">
                  Last reviewed{" "}
                  {submission.reviewedAt?.toDate?.()?.toLocaleString() || ""}
                </p>
              )}

              <div className="flex justify-end gap-2">
                {status === "accepted" && (
                  <Badge className="border-green-500/30 bg-green-500/10 text-green-400">
                    Accepting
                  </Badge>
                )}
                {status === "rejected" && (
                  <Badge className="border-red-500/30 bg-red-500/10 text-red-400">
                    Rejecting
                  </Badge>
                )}
                <Button
                  onClick={handleSave}
                  disabled={
                    !status || updateStatus.isPending
                  }
                >
                  {updateStatus.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Review
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
