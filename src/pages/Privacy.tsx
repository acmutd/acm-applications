import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Separator } from "@/components/ui/separator";

export function Privacy() {
  usePageTitle("Privacy");

  return (
    <PageContainer>
      <div className="mx-auto max-w-2xl py-8">
        <h1 className="text-3xl font-semibold">Privacy</h1>
        <p className="mt-2 text-muted-foreground">
          Last updated: March 2026
        </p>

        <Separator className="my-8" />

        <div className="space-y-8">
          <section>
            <h2 className="text-lg font-semibold">The short version</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              We only collect what you explicitly give us. No trackers, no
              analytics cookies, no selling your data. This is a student-run
              tool built for our own chapter, and we have zero interest in doing
              anything weird with your information.
            </p>
          </section>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">What we collect</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">Google account info</strong>:{" "}
                When you sign in with Google, we receive your name, email
                address, and profile photo. That's it. We don't request access
                to your contacts, calendar, or anything else.
              </p>
              <p>
                <strong className="text-foreground">Application responses</strong>:{" "}
                Whatever you type into an application form gets stored so
                reviewers can read it. This includes free-text answers,
                selections, links, and any files you upload.
              </p>
              <p>
                <strong className="text-foreground">File uploads</strong>:{" "}
                Uploaded files are stored in a private Google Drive folder
                managed by ACM at UTD. Only application managers can access
                them. Managers can delete all uploaded files after an
                application closes.
              </p>
            </CardContent>
          </Card>

          <section>
            <h2 className="text-lg font-semibold">What we don't collect</h2>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
              <li>No tracking cookies or third-party analytics</li>
              <li>No IP address logging</li>
              <li>No browsing behavior or device fingerprinting</li>
              <li>No data shared with advertisers (obviously, given that there ARE no advertisers)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold">Who can see your data</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your application responses are visible to the managers of the
              specific application you applied to. Managers are ACM officers.
              Your data is  never shared across applications or with people outside
              the review team.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold">Where your data lives</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Text data (your profile, application responses, review status) is
              stored in Google Cloud Firestore. Files are stored in Google
              Drive. Both are hosted on Google Cloud infrastructure in the
              United States.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold">Deleting your data</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              If you want your data removed, reach out to us at{" "}
              <a
                href="mailto:contact@acmutd.co"
                className="text-foreground underline transition hover:text-muted-foreground"
              >
                contact@acmutd.co
              </a>{" "}
              and we'll take care of it. We don't hold onto anything longer
              than we need to.
            </p>
          </section>

          <Separator />

          <p className="text-xs text-muted-foreground">
            ACM respects your privacy. If you have questions, just email us.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
