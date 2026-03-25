import { Link } from "react-router-dom";
import { PageContainer } from "@/components/layout/page-container";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAccentBar,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { FileText, Send, CheckCircle } from "lucide-react";

export function Home() {
  usePageTitle();

  return (
    <PageContainer>
      {/* Hero */}
      <div className="flex flex-col items-center py-16 text-center">
        <div className="mb-4 h-1.5 w-14 rounded-full bg-acm-gradient" />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          ACM Applications
        </h1>
        <p className="mt-4 max-w-lg text-lg text-muted-foreground">
          Apply to join ACM&apos;s divisions and boards. One place for every
          open role - browse, apply, done.
        </p>
        <Button asChild className="mt-8" size="lg">
          <Link to="/applications">Browse Applications</Link>
        </Button>
      </div>

      {/* How it works */}
      <div className="mx-auto grid max-w-3xl gap-6 pb-16 sm:grid-cols-3">
        {[
          {
            icon: FileText,
            title: "Browse",
            description:
              "See what's open across every ACM division. No sign-in needed to look around.",
            division: "projects" as const,
          },
          {
            icon: Send,
            title: "Apply",
            description:
              "Sign in with Google and fill out the application. Most take under 5 minutes.",
            division: "acm" as const,
          },
          {
            icon: CheckCircle,
            title: "Hear Back",
            description:
              "Track your application status in real time. We'll let you know either way.",
            division: "education" as const,
          },
        ].map((step) => (
          <Card key={step.title}>
            <CardHeader>
              <CardAccentBar division={step.division} />
              <div className="flex items-center gap-2">
                <step.icon className="h-5 w-5 text-muted-foreground" />
                <CardTitle>{step.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription>{step.description}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
