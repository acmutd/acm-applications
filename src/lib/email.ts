interface Recipient {
  name: string;
  email: string;
}

interface EmailTemplate {
  subject: string;
  body: string;
}

interface SendEmailsResult {
  sent: number;
  failed: number;
}

const FOOTER_HTML = `
<hr style="border: none; border-top: 1px solid #333; margin: 32px 0 16px;" />
<p style="font-size: 12px; color: #888; line-height: 1.5;">
  ACM Applications &middot; ACM at UTD<br />
  This is an automated message sent on behalf of the application review team.<br />
  Please do not reply to this email.
</p>
`;

export const TEMPLATE_VARIABLES = [
  { key: "{name}", description: "Applicant's name" },
  { key: "{email}", description: "Applicant's email" },
  { key: "{applicationTitle}", description: "Application title" },
  { key: "{division}", description: "Division name" },
];

export function renderTemplate(
  template: string,
  vars: Record<string, string>,
): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(key, value);
  }
  return result;
}

export function renderEmailHtml(body: string): string {
  // Convert newlines to <br> and wrap in basic styling
  const htmlBody = body
    .split("\n")
    .map((line) => (line.trim() === "" ? "<br />" : `<p style="margin: 0 0 8px; font-size: 14px; color: #e0e0e0; line-height: 1.6;">${line}</p>`))
    .join("\n");

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin: 0; padding: 32px; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #141414; border: 1px solid #262626; border-radius: 12px; padding: 32px;">
    ${htmlBody}
    ${FOOTER_HTML}
  </div>
</body>
</html>`;
}

export async function sendRejectionEmails(
  recipients: Recipient[],
  template: EmailTemplate,
  applicationTitle: string,
  division: string,
): Promise<SendEmailsResult> {
  const emails = recipients.map((r) => {
    const vars: Record<string, string> = {
      "{name}": r.name,
      "{email}": r.email,
      "{applicationTitle}": applicationTitle,
      "{division}": division,
    };

    const subject = renderTemplate(template.subject, vars);
    const body = renderTemplate(template.body, vars);
    const html = renderEmailHtml(body);

    return { to: r.email, subject, html };
  });

  const res = await fetch("/api/send-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ emails }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to send emails: ${err}`);
  }

  return res.json();
}
