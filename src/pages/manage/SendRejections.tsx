import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useApplication } from "@/hooks/useApplications";
import { useSubmissions } from "@/hooks/useSubmissions";
import {
  sendRejectionEmails,
  renderTemplate,
  TEMPLATE_VARIABLES,
} from "@/lib/email";
import { DIVISION_LABELS, type Division } from "@/types";
import {
  ArrowLeft,
  Send,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

export function SendRejections() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: application, isLoading: appLoading } = useApplication(id!);
  const { data: submissions, isLoading: subsLoading } = useSubmissions(id!);
  usePageTitle(
    application
      ? `Send Rejections — ${application.title}`
      : "Send Rejections",
  );

  const [subject, setSubject] = useState(
    "Update on your application — {applicationTitle}",
  );
  const [body, setBody] = useState(
    `Hi {name},

Thank you for applying for {applicationTitle}.

[Your message here]

Best,
The {division} Team`,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [showRecipients, setShowRecipients] = useState(false);
  const [showVariables, setShowVariables] = useState(false);
  const [result, setResult] = useState<{
    sent: number;
    failed: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (appLoading || subsLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-6 h-96 rounded-xl" />
      </PageContainer>
    );
  }

  if (!application || !submissions) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">Application Not Found</h1>
      </PageContainer>
    );
  }

  const rejected = submissions.filter((s) => s.status === "rejected");
  const divisionLabel = DIVISION_LABELS[application.division];

  const previewRecipient = rejected[0];
  const previewVars: Record<string, string> = previewRecipient
    ? {
        "{name}": previewRecipient.userName,
        "{email}": previewRecipient.userEmail,
        "{applicationTitle}": application.title,
        "{division}": divisionLabel,
      }
    : {};

  async function handleSend() {
    setSending(true);
    setError(null);
    try {
      const recipients = rejected.map((s) => ({
        name: s.userName,
        email: s.userEmail,
      }));
      const res = await sendRejectionEmails(
        recipients,
        { subject, body },
        application!.title,
        divisionLabel,
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send emails");
    } finally {
      setSending(false);
      setConfirmOpen(false);
    }
  }

  if (result) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        {result.failed === 0 ? (
          <>
            <CheckCircle className="mb-4 h-12 w-12 text-green-400" />
            <h1 className="text-xl font-semibold">Emails sent!</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {result.sent} rejection email{result.sent !== 1 && "s"} sent
              successfully.
            </p>
          </>
        ) : (
          <>
            <AlertCircle className="mb-4 h-12 w-12 text-yellow-400" />
            <h1 className="text-xl font-semibold">Partially sent</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {result.sent} sent, {result.failed} failed. Check the console for
              details.
            </p>
          </>
        )}
        <Button asChild className="mt-6">
          <Link to={`/manage/${id}`}>Back to Submissions</Link>
        </Button>
      </PageContainer>
    );
  }

  if (rejected.length === 0) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-xl font-semibold">No Rejected Candidates</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          There are no rejected submissions to send emails to.
        </p>
        <Button asChild variant="secondary" className="mt-4">
          <Link to={`/manage/${id}`}>Back to Submissions</Link>
        </Button>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to={`/manage/${id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Submissions
        </Link>
      </Button>

      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge division={application.division as Division}>
              {divisionLabel}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {rejected.length} recipient{rejected.length !== 1 && "s"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold">Send Rejection Emails</h1>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link to={`/manage/${id}`}>Cancel</Link>
          </Button>
          <Button
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={!subject.trim() || !body.trim()}
          >
            <Send className="mr-2 h-4 w-4" />
            Send {rejected.length} Email{rejected.length !== 1 && "s"}
          </Button>
        </div>
      </div>

      {/* Subject — full width */}
      <div className="mt-4 space-y-1">
        <Label className="text-xs text-muted-foreground">Subject</Label>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      {/* Compose + Preview side by side */}
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {/* Compose */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Body</Label>
            <button
              type="button"
              onClick={() => setShowVariables(true)}
              className="text-xs text-muted-foreground transition hover:text-foreground"
            >
              View variables
            </button>
          </div>
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="min-h-[400px] font-mono text-sm"
          />
        </div>

        {/* Preview */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Preview</Label>
            <button
              type="button"
              onClick={() => setShowRecipients(true)}
              className="text-xs text-muted-foreground transition hover:text-foreground"
            >
              View recipients
            </button>
          </div>
          <Card className="min-h-[400px]">
            <CardHeader>
              <CardTitle className="text-sm">
                {renderTemplate(subject, previewVars)}
              </CardTitle>
              {previewRecipient && (
                <p className="text-xs text-muted-foreground">
                  To: {previewRecipient.userName} &lt;{previewRecipient.userEmail}&gt;
                </p>
              )}
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm text-muted-foreground">
                {renderTemplate(body, previewVars)}
              </div>
              <hr className="my-6 border-border" />
              <p className="text-xs text-muted-foreground">
                ACM Applications &middot; ACM at UTD
                <br />
                This is an automated message sent on behalf of the application
                review team.
                <br />
                Please do not reply to this email.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Recipients modal */}
      <Dialog open={showRecipients} onOpenChange={setShowRecipients}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Recipients ({rejected.length})</DialogTitle>
            <DialogDescription>
              Each person below will receive a personalized email.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {rejected.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2"
              >
                <span className="text-sm">{s.userName}</span>
                <span className="text-xs text-muted-foreground">
                  {s.userEmail}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Variables modal */}
      <Dialog open={showVariables} onOpenChange={setShowVariables}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Template Variables</DialogTitle>
            <DialogDescription>
              Use these in the subject or body. They'll be replaced with each
              recipient's info.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {TEMPLATE_VARIABLES.map((v) => (
              <div
                key={v.key}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2"
              >
                <code className="text-sm text-foreground">{v.key}</code>
                <span className="text-xs text-muted-foreground">
                  {v.description}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Send {rejected.length} rejection email
              {rejected.length !== 1 && "s"}?
            </DialogTitle>
            <DialogDescription>
              Each recipient will receive a personalized email. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSend} disabled={sending}>
              {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
