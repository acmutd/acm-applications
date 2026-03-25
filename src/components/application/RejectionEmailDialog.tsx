import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  sendRejectionEmails,
  renderTemplate,
  TEMPLATE_VARIABLES,
} from "@/lib/email";
import type { Submission } from "@/types";
import { Loader2, Send, CheckCircle, AlertCircle } from "lucide-react";

interface RejectionEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rejectedSubmissions: Submission[];
  applicationTitle: string;
  division: string;
}

export function RejectionEmailDialog({
  open,
  onOpenChange,
  rejectedSubmissions,
  applicationTitle,
  division,
}: RejectionEmailDialogProps) {
  const [subject, setSubject] = useState(
    `Update on your application — {applicationTitle}`,
  );
  const [body, setBody] = useState(
    `Hi {name},

Thank you for applying for {applicationTitle}.

[Your message here]

Best,
The {division} Team`,
  );
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{
    sent: number;
    failed: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewRecipient = rejectedSubmissions[0];
  const previewVars: Record<string, string> = previewRecipient
    ? {
        "{name}": previewRecipient.userName,
        "{email}": previewRecipient.userEmail,
        "{applicationTitle}": applicationTitle,
        "{division}": division,
      }
    : {};

  async function handleSend() {
    setSending(true);
    setError(null);
    try {
      const recipients = rejectedSubmissions.map((s) => ({
        name: s.userName,
        email: s.userEmail,
      }));
      const res = await sendRejectionEmails(
        recipients,
        { subject, body },
        applicationTitle,
        division,
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send emails");
    } finally {
      setSending(false);
    }
  }

  function handleClose() {
    onOpenChange(false);
    // Reset state after close animation
    setTimeout(() => {
      setResult(null);
      setError(null);
    }, 200);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        {result ? (
          <div className="flex flex-col items-center py-6 text-center">
            {result.failed === 0 ? (
              <>
                <CheckCircle className="mb-3 h-10 w-10 text-green-400" />
                <DialogHeader className="items-center sm:text-center">
                  <DialogTitle>Emails sent!</DialogTitle>
                  <DialogDescription>
                    {result.sent} rejection email{result.sent !== 1 && "s"}{" "}
                    sent successfully.
                  </DialogDescription>
                </DialogHeader>
              </>
            ) : (
              <>
                <AlertCircle className="mb-3 h-10 w-10 text-yellow-400" />
                <DialogHeader className="items-center sm:text-center">
                  <DialogTitle>Partially sent</DialogTitle>
                  <DialogDescription>
                    {result.sent} sent, {result.failed} failed. Check the
                    console for details.
                  </DialogDescription>
                </DialogHeader>
              </>
            )}
            <Button className="mt-4" onClick={handleClose}>
              Done
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Send Rejection Emails</DialogTitle>
              <DialogDescription>
                Compose a rejection email for {rejectedSubmissions.length}{" "}
                rejected candidate{rejectedSubmissions.length !== 1 && "s"}.
                Each email will be personalized using template variables.
              </DialogDescription>
            </DialogHeader>

            {/* Recipients */}
            <div>
              <Label className="text-xs text-muted-foreground">
                Recipients ({rejectedSubmissions.length})
              </Label>
              <div className="mt-1 flex flex-wrap gap-1">
                {rejectedSubmissions.map((s) => (
                  <Badge key={s.id} variant="outline" className="text-xs">
                    {s.userName}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Template variables hint */}
            <div className="rounded-md border border-border bg-secondary/30 px-3 py-2">
              <p className="text-xs font-medium text-muted-foreground">
                Template variables
              </p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                {TEMPLATE_VARIABLES.map((v) => (
                  <span key={v.key} className="text-xs text-muted-foreground">
                    <code className="text-foreground">{v.key}</code> —{" "}
                    {v.description}
                  </span>
                ))}
              </div>
            </div>

            <Tabs defaultValue="compose">
              <TabsList>
                <TabsTrigger value="compose">Compose</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>

              <TabsContent value="compose" className="space-y-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Body</Label>
                  <Textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={12}
                    className="font-mono text-sm"
                  />
                </div>
              </TabsContent>

              <TabsContent value="preview" className="space-y-3">
                {previewRecipient && (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Previewing for: {previewRecipient.userName} (
                      {previewRecipient.userEmail})
                    </p>
                    <div className="rounded-md border border-border bg-secondary/30 p-4">
                      <p className="text-sm font-medium">
                        {renderTemplate(subject, previewVars)}
                      </p>
                      <div className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                        {renderTemplate(body, previewVars)}
                      </div>
                      <hr className="my-4 border-border" />
                      <p className="text-xs text-muted-foreground">
                        ACM Applications &middot; ACM at UTD
                        <br />
                        This is an automated message sent on behalf of the
                        application review team.
                        <br />
                        Please do not reply to this email.
                      </p>
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>

            {error && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <DialogFooter>
              <Button variant="secondary" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={sending || !subject.trim() || !body.trim()}
              >
                {sending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Send {rejectedSubmissions.length} Email
                {rejectedSubmissions.length !== 1 && "s"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
