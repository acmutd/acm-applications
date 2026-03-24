import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApplication } from "@/hooks/useApplications";
import { useCreateSubmission } from "@/hooks/useSubmissions";
import { useAuth } from "@/hooks/useAuth";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardAccentBar } from "@/components/ui/card";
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
import { Loader2 } from "lucide-react";
import {
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";
import { getSubmissionsCollection } from "@/lib/firestore";
import { useQuery } from "@tanstack/react-query";

export function Apply() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, userDoc } = useAuth();
  const { data: application, isLoading } = useApplication(id!);
  const createSubmission = useCreateSubmission();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Check for existing submission
  const { data: existingSubmission } = useQuery({
    queryKey: ["submissions", "check", id, user?.uid],
    queryFn: async () => {
      if (!user || !id) return null;
      const col = getSubmissionsCollection();
      const q = query(
        col,
        where("applicationId", "==", id),
        where("userId", "==", user.uid),
        limit(1),
      );
      const snapshot = await getDocs(q);
      return snapshot.empty ? null : snapshot.docs[0].data();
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
      // Link: must be a valid URL
      if (q.type === "link") return isValidUrl(answer.value);
      // Checkbox: ensure at least one selected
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

    const answerArray = sortedQuestions.map(
      (q) =>
        answers[q.id] || { questionId: q.id, value: "" },
    );

    try {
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
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Submission error:", err);
    }
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-2xl">
        <CardAccentBar division={application.division as Division} />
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
              applicationId={application.id}
              onChange={(value, fileUrl) =>
                updateAnswer(question.id, value, fileUrl)
              }
            />
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={() => setConfirmOpen(true)}
            disabled={!isValid() || createSubmission.isPending}
          >
            {createSubmission.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Submit Application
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
