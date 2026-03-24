import { useEffect, useState } from "react";
import { Outlet, useParams } from "react-router-dom";
import { getDoc } from "firebase/firestore";
import { getApplicationDoc } from "@/lib/firestore";
import { useAuth } from "@/hooks/useAuth";
import { PageContainer } from "@/components/layout/page-container";
import { Loader2, ShieldX } from "lucide-react";

export function ManagerGuard() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [checking, setChecking] = useState(true);
  const [isManager, setIsManager] = useState(false);

  useEffect(() => {
    async function checkAccess() {
      if (!id || !user) {
        setChecking(false);
        return;
      }

      try {
        const snapshot = await getDoc(getApplicationDoc(id));
        if (snapshot.exists()) {
          const data = snapshot.data();
          setIsManager(data.managers.includes(user.uid));
        }
      } catch (error) {
        console.error("Error checking manager access:", error);
      }
      setChecking(false);
    }

    checkAccess();
  }, [id, user]);

  if (checking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isManager) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <ShieldX className="mb-4 h-12 w-12 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Access Denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don&apos;t have permission to manage this application.
        </p>
      </PageContainer>
    );
  }

  return <Outlet />;
}
