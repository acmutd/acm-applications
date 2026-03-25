import { Link } from "react-router-dom";
import { PageContainer } from "@/components/layout/page-container";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";

export function NotFound() {
  usePageTitle("Not Found");

  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="text-4xl font-semibold">404</h1>
      <p className="mt-2 text-muted-foreground">
        This page doesn't exist. Maybe it never did.
      </p>
      <Button asChild variant="secondary" className="mt-6">
        <Link to="/">Go Home</Link>
      </Button>
    </PageContainer>
  );
}
