import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardAccentBar } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export function Login() {
  usePageTitle("Sign In");
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo") || "/applications";

  useEffect(() => {
    if (!loading && user) {
      navigate(returnTo, { replace: true });
    }
  }, [user, loading, navigate, returnTo]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <PageContainer className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-sm p-8 text-center">
        <CardAccentBar className="mx-auto" />
        <img
          src="/assets/acm-logo.png"
          alt="ACM"
          className="mx-auto mb-6 h-16"
        />
        <h1 className="text-xl font-semibold">Sign in to ACM Applications</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          One click, that's it.
        </p>
        <Button className="mt-6 w-full" onClick={signIn}>
          Sign in with Google
        </Button>
      </Card>
    </PageContainer>
  );
}
