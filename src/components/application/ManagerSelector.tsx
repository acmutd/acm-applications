import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { Plus, X, Crown } from "lucide-react";

interface ManagerSelectorProps {
  managerEmails: string[];
  onChange: (emails: string[]) => void;
}

export function ManagerSelector({
  managerEmails,
  onChange,
}: ManagerSelectorProps) {
  const { userDoc } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  function addManager() {
    setError(null);
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) return;

    if (!trimmed.endsWith("@acmutd.co")) {
      setError("Manager must have an @acmutd.co email.");
      return;
    }

    if (trimmed === userDoc?.email) {
      setError("You're already added as the creator.");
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

  return (
    <div className="space-y-4">
      {/* Creator (pinned) */}
      <div>
        <Label className="text-xs text-muted-foreground">Creator (you)</Label>
        <div className="mt-1 flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-3 py-2">
          <Crown className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{userDoc?.displayName}</span>
          <span className="text-xs text-muted-foreground">
            {userDoc?.email}
          </span>
        </div>
      </div>

      {/* Additional managers */}
      {managerEmails.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">
            Additional Managers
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
    </div>
  );
}
