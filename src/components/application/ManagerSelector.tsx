import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { getDocs, query, where, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Plus, X, Crown } from "lucide-react";

interface Manager {
  uid: string;
  email: string;
  displayName: string;
  isCreator?: boolean;
}

interface ManagerSelectorProps {
  managerEmails: string[];
  onChange: (emails: string[]) => void;
  /** Existing manager UIDs to resolve (for edit mode) */
  existingManagerUids?: string[];
}

export function ManagerSelector({
  managerEmails,
  onChange,
  existingManagerUids,
}: ManagerSelectorProps) {
  const { user, userDoc } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [existingManagers, setExistingManagers] = useState<Manager[]>([]);
  const [loadingExisting, setLoadingExisting] = useState(false);

  // Resolve existing manager UIDs to user info
  useEffect(() => {
    if (!existingManagerUids || existingManagerUids.length === 0) return;

    async function resolve() {
      setLoadingExisting(true);
      const managers: Manager[] = [];

      for (const uid of existingManagerUids!) {
        if (uid === user?.uid) {
          managers.push({
            uid,
            email: userDoc?.email ?? user?.email ?? "",
            displayName: userDoc?.displayName ?? user?.displayName ?? "",
            isCreator: true,
          });
          continue;
        }

        try {
          const q = query(collection(db, "users"), where("uid", "==", uid));
          const snap = await getDocs(q);
          if (!snap.empty) {
            const data = snap.docs[0].data();
            managers.push({
              uid,
              email: data.email,
              displayName: data.displayName,
            });
          } else {
            managers.push({ uid, email: uid, displayName: "Unknown user" });
          }
        } catch {
          managers.push({ uid, email: uid, displayName: "Unknown user" });
        }
      }

      setExistingManagers(managers);
      setLoadingExisting(false);
    }

    resolve();
  }, [existingManagerUids, user, userDoc]);

  function addManager() {
    setError(null);
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) return;

    if (!trimmed.endsWith("@acmutd.co")) {
      setError("Manager must have an @acmutd.co email.");
      return;
    }

    if (trimmed === userDoc?.email || trimmed === user?.email) {
      setError("You're already added as a manager.");
      return;
    }

    // Check against existing resolved managers
    if (existingManagers.some((m) => m.email === trimmed)) {
      setError("This person is already a manager.");
      return;
    }

    if (managerEmails.includes(trimmed)) {
      setError("This person is already a manager.");
      return;
    }

    onChange([...managerEmails, trimmed]);
    setEmail("");
  }

  function removeManager(emailToRemove: string) {
    onChange(managerEmails.filter((e) => e !== emailToRemove));
  }

  function removeExistingManager(uid: string) {
    setExistingManagers((prev) => prev.filter((m) => m.uid !== uid));
  }

  /** Get all manager UIDs for saving — existing (minus removed) + new (resolved by email) */
  const allManagerUids = existingManagers.map((m) => m.uid);

  return (
    <div className="space-y-4">
      {/* Existing managers (edit mode) */}
      {loadingExisting ? (
        <div className="space-y-2">
          <Skeleton className="h-10 rounded-md" />
          <Skeleton className="h-10 rounded-md" />
        </div>
      ) : existingManagers.length > 0 ? (
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">
            Current Managers
          </Label>
          {existingManagers.map((m) => (
            <div
              key={m.uid}
              className="flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-3 py-2"
            >
              {m.isCreator && <Crown className="h-4 w-4 text-muted-foreground" />}
              <span className="text-sm">{m.displayName}</span>
              <span className="text-xs text-muted-foreground">{m.email}</span>
              {!m.isCreator && (
                <button
                  type="button"
                  onClick={() => removeExistingManager(m.uid)}
                  className="ml-auto text-muted-foreground transition hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Creator (create mode) */}
          <div>
            <Label className="text-xs text-muted-foreground">Creator (you)</Label>
            <div className="mt-1 flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-3 py-2">
              <Crown className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{userDoc?.displayName ?? user?.displayName}</span>
              <span className="text-xs text-muted-foreground">
                {userDoc?.email ?? user?.email}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Newly added managers (by email) */}
      {managerEmails.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">
            New Managers
          </Label>
          {managerEmails.map((e) => (
            <div
              key={e}
              className="flex items-center gap-2 rounded-md border border-border px-3 py-2"
            >
              <span className="flex-1 text-sm">{e}</span>
              <button
                type="button"
                onClick={() => removeManager(e)}
                className="text-muted-foreground transition hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add manager */}
      <div className="space-y-2">
        <Label>Add Manager</Label>
        <div className="flex gap-2">
          <Input
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="name@acmutd.co"
            onKeyDown={(e) => e.key === "Enter" && addManager()}
          />
          <Button type="button" variant="secondary" onClick={addManager}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <p className="text-xs text-muted-foreground">
        Managers can view and review all submissions for this application. They
        must have an @acmutd.co account.
      </p>

      {/* Hidden data for the parent to read */}
      <input type="hidden" data-manager-uids={JSON.stringify(allManagerUids)} />
    </div>
  );
}

/** Helper to get resolved UIDs from the ManagerSelector's state */
export function useManagerUids() {
  // This is handled via the existingManagerUids prop flow
}
