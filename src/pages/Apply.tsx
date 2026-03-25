import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useBeforeUnload } from "react-router-dom";
import { useApplication } from "@/hooks/useApplications";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useCreateSubmission } from "@/hooks/useSubmissions";
import { uploadToDrive } from "@/lib/drive";
import { useAuth } from "@/hooks/useAuth";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { QuestionRenderer } from "@/components/application/QuestionRenderer";
import { DIVISION_LABELS, type Answer, type Division } from "@/types";
import { CheckCircle, Loader2, Info } from "lucide-react";
import {
  getDocs,
  query,
  where,
  limit,
  collection,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useQuery } from "@tanstack/react-query";

function getDraftKey(applicationId: string, userId: string) {
  return `draft-${applicationId}-${userId}`;
}

export function Apply() {
  const { id } = useParams<{ id: string }>();
  const { user, userDoc } = useAuth();
  const { data: application, isLoading } = useApplication(id!);
  usePageTitle(application ? `Apply — ${application.title}` : "Apply");
  const createSubmission = useCreateSubmission();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [pendingFiles, setPendingFiles] = useState<Record<string, globalThis.File>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const hasAnswers = Object.values(answers).some((a) => a.value.trim());

  // Load draft from localStorage
  useEffect(() => {
    if (!id || !user) return;
    try {
      const saved = localStorage.getItem(getDraftKey(id, user.uid));
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, Answer>;
        if (Object.keys(parsed).length > 0) {
          setAnswers(parsed);
          setDraftRestored(true);
        }
      }
    } catch {
      // ignore corrupt data
    }
  }, [id, user]);

  // Auto-save draft to localStorage on change
  useEffect(() => {
    if (!id || !user || submitted) return;
    if (!hasAnswers) return;
    try {
      localStorage.setItem(getDraftKey(id, user.uid), JSON.stringify(answers));
    } catch {
      // storage full, ignore
    }
  }, [answers, id, user, submitted, hasAnswers]);

  // Warn before leaving with unsaved changes
  useBeforeUnload(
    useCallback(
      (e: BeforeUnloadEvent) => {
        if (hasAnswers && !submitted) {
          e.preventDefault();
        }
      },
      [hasAnswers, submitted],
    ),
  );

  // Check for existing submission
  const { data: existingSubmission } = useQuery({
    queryKey: ["submissions", "check", id, user?.uid],
    queryFn: async () => {
      if (!user || !id) return null;
      const q = query(
        collection(db, "submissions"),
        where("applicationId", "==", id),
        where("userId", "==", user.uid),
        limit(1),
      );
      const snapshot = await getDocs(q);
      return snapshot.empty ? null : { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
    },
    enabled: !!user && !!id,
  });

  if (isLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-96 rounded-xl" />
      </PageContainer>
    );
  }

  if (!application) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Application Not Found</h1>
        <Button asChild variant="secondary" className="mt-4">
          <Link to="/applications">Browse Applications</Link>
        </Button>
      </PageContainer>
    );
  }

  if (application.status !== "open") {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">This application is closed.</h1>
        <Button asChild variant="secondary" className="mt-4">
          <Link to="/applications">Browse Applications</Link>
        </Button>
      </PageContainer>
    );
  }

  if (existingSubmission) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Already Submitted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You've already applied to this one. Check your status below.
        </p>
        <Button asChild variant="secondary" className="mt-4">
          <Link to="/my-applications">My Applications</Link>
        </Button>
      </PageContainer>
    );
  }

  if (submitted) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <CheckCircle className="mb-4 h-12 w-12 text-green-400" />
        <h1 className="text-xl font-semibold">Application Submitted!</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You're all set. We'll let you know when there's an update.
        </p>
        <Button asChild className="mt-6">
          <Link to="/my-applications">View My Applications</Link>
        </Button>
      </PageContainer>
    );
  }

  const sortedQuestions = [...application.questions].sort(
    (a, b) => a.order - b.order,
  );

  function updateAnswer(questionId: string, value: string, fileUrl?: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { questionId, value, fileUrl },
    }));
  }

  function handleFileSelect(questionId: string, file: globalThis.File | null) {
    setPendingFiles((prev) => {
      const next = { ...prev };
      if (file) {
        next[questionId] = file;
      } else {
        delete next[questionId];
      }
      return next;
    });
  }

  function isValidUrl(str: string): boolean {
    try {
      const url = new URL(str.match(/^https?:\/\//) ? str : `https://${str}`);
      return !!url.hostname.includes(".");
    } catch {
      return false;
    }
  }

  function isValid(): boolean {
    return sortedQuestions.every((q) => {
      if (q.type === "text_section") return true;
      if (!q.required) return true;
      const answer = answers[q.id];
      if (!answer || !answer.value.trim()) return false;
      if (q.type === "link") return isValidUrl(answer.value);
      if (q.type === "checkbox") {
        try {
          const selected = JSON.parse(answer.value);
          return Array.isArray(selected) && selected.length > 0;
        } catch {
          return false;
        }
      }
      return true;
    });
  }

  async function handleSubmit() {
    if (!user || !application) return;
    setSubmitting(true);

    try {
      // Upload any pending files to Drive first
      const fileUrls: Record<string, string> = {};
      for (const [questionId, file] of Object.entries(pendingFiles)) {
        const subfolder = `${application.id}/${user.uid}/${questionId}`;
        const { webViewLink } = await uploadToDrive(file, subfolder);
        fileUrls[questionId] = webViewLink;
      }

      // Build answer array with file URLs injected
      const answerArray = sortedQuestions.map((q) => {
        const answer = answers[q.id] || { questionId: q.id, value: "" };
        if (q.type === "file_upload" && fileUrls[q.id]) {
          return { ...answer, fileUrl: fileUrls[q.id] };
        }
        return answer;
      });

      await createSubmission.mutateAsync({
        applicationId: application.id,
        applicationTitle: application.title,
        applicationDivision: application.division,
        userId: user.uid,
        userEmail: userDoc?.email ?? user.email ?? "",
        userName: userDoc?.displayName ?? user.displayName ?? "",
        status: "submitted",
        answers: answerArray,
      });

      localStorage.removeItem(getDraftKey(application.id, user.uid));
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Submission error:", err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-2xl">
        {draftRestored && (
          <div className="mb-6 flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
            <Info className="h-4 w-4 shrink-0" />
            Draft restored from your last visit.
            <button
              className="ml-auto text-xs underline hover:text-foreground"
              onClick={() => {
                setAnswers({});
                setDraftRestored(false);
                if (id && user) localStorage.removeItem(getDraftKey(id, user.uid));
              }}
            >
              Clear draft
            </button>
          </div>
        )}

        <Badge division={application.division as Division}>
          {DIVISION_LABELS[application.division]}
        </Badge>
        <h1 className="mt-3 text-2xl font-semibold">{application.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {application.description}
        </p>

        <div className="mt-8 space-y-6">
          {sortedQuestions.map((question) => (
            <QuestionRenderer
              key={question.id}
              question={question}
              answer={answers[question.id]}
              onChange={(value, fileUrl) =>
                updateAnswer(question.id, value, fileUrl)
              }
              onFileSelect={handleFileSelect}
            />
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={() => setConfirmOpen(true)}
            disabled={!isValid() || submitting}
          >
            {submitting && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {submitting ? "Submitting..." : "Submit Application"}
          </Button>
        </div>

        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Submit your application?</DialogTitle>
              <DialogDescription>
                You won't be able to edit your answers after submitting.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
                Go Back
              </Button>
              <Button
                onClick={() => {
                  setConfirmOpen(false);
                  handleSubmit();
                }}
              >
                Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageContainer>
  );
}
