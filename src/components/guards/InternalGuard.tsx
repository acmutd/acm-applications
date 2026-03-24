import { Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { ShieldX } from "lucide-react";

export function InternalGuard() {
  const { isInternal, signOut } = useAuth();

  if (!isInternal) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <ShieldX className="mb-4 h-12 w-12 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Internal Access Only</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          You need an @acmutd.co account to access this page. If you think this
          is an error, try signing in with your internal account.
        </p>
        <Button variant="secondary" className="mt-6" onClick={signOut}>
          Sign out &amp; try another account
        </Button>
      </PageContainer>
    );
  }

  return <Outlet />;
}
