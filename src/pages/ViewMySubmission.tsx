import { useParams, Link } from "react-router-dom";
import { PageContainer } from "@/components/layout/page-container";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useApplication } from "@/hooks/useApplications";
import { useSubmission } from "@/hooks/useSubmissions";
import {
  DIVISION_LABELS,
  QUESTION_TYPE_LABELS,
  type Division,
} from "@/types";
import { ArrowLeft, ExternalLink, FileDown } from "lucide-react";

export function ViewMySubmission() {
  const { subId } = useParams<{ subId: string }>();
  const { data: submission, isLoading: subLoading } = useSubmission(subId!);
  const { data: application, isLoading: appLoading } = useApplication(
    submission?.applicationId ?? "",
  );

  usePageTitle(
    submission ? `My Answers — ${submission.applicationTitle}` : "My Answers",
  );

  if (subLoading || appLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-4 h-96 rounded-xl" />
      </PageContainer>
    );
  }

  if (!submission) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Submission Not Found</h1>
        <Button asChild variant="secondary" className="mt-4">
          <Link to="/my-applications">My Applications</Link>
        </Button>
      </PageContainer>
    );
  }

  const questions = application?.questions
    ? [...application.questions].sort((a, b) => a.order - b.order)
    : [];

  return (
    <PageContainer>
      <div className="mx-auto max-w-2xl">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/my-applications">
            <ArrowLeft className="mr-2 h-4 w-4" />
            My Applications
          </Link>
        </Button>

        <Badge division={submission.applicationDivision as Division}>
          {DIVISION_LABELS[submission.applicationDivision]}
        </Badge>
        <h1 className="mt-3 text-2xl font-semibold">
          {submission.applicationTitle}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Submitted{" "}
          {submission.submittedAt?.toDate?.()?.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>

        <div className="mt-8 space-y-6">
          {questions.length > 0
            ? questions.map((question, i) => {
                if (question.type === "text_section") return null;

                const answer = submission.answers.find(
                  (a) => a.questionId === question.id,
                );
                return (
                  <div key={question.id}>
                    <p className="text-xs text-muted-foreground">
                      Question {i + 1} &middot;{" "}
                      {QUESTION_TYPE_LABELS[question.type]}
                    </p>
                    <p className="mt-1 font-medium">{question.text}</p>
                    <div className="mt-2">
                      {!answer || !answer.value ? (
                        <p className="text-sm italic text-muted-foreground">
                          No answer provided
                        </p>
                      ) : question.type === "checkbox" ? (
                        <ul className="list-inside list-disc space-y-0.5 text-sm">
                          {(() => {
                            try {
                              return (JSON.parse(answer.value) as string[]).map(
                                (item) => <li key={item}>{item}</li>,
                              );
                            } catch {
                              return <li>{answer.value}</li>;
                            }
                          })()}
                        </ul>
                      ) : question.type === "link" ? (
                        <a
                          href={
                            answer.value.match(/^https?:\/\//)
                              ? answer.value
                              : `https://${answer.value}`
                          }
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
                          {answer.value || "View file"}
                        </a>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">
                          {answer.value}
                        </p>
                      )}
                    </div>
                    {i < questions.length - 1 && (
                      <Separator className="mt-6" />
                    )}
                  </div>
                );
              })
            : submission.answers.map((answer, i) => (
                <div key={answer.questionId}>
                  <p className="text-xs text-muted-foreground">
                    Answer {i + 1}
                  </p>
                  <p className="mt-2 text-sm whitespace-pre-wrap">
                    {answer.value || "No answer"}
                  </p>
                  {i < submission.answers.length - 1 && (
                    <Separator className="mt-6" />
                  )}
                </div>
              ))}
        </div>
      </div>
    </PageContainer>
  );
}
