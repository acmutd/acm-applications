import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { addDoc, updateDoc, doc, collection, getDocs, query, where, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";
import { useApplication } from "@/hooks/useApplications";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Card,
  CardAccentBar,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuestionBuilder } from "@/components/application/QuestionBuilder";
import { ManagerSelector } from "@/components/application/ManagerSelector";
import {
  DIVISIONS,
  DIVISION_LABELS,
  type Division,
  type Question,
  type ApplicationVisibility,
} from "@/types";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";

interface WizardData {
  title: string;
  description: string;
  division: Division | "";
  openDate: string;
  closeDate: string;
  visibility: ApplicationVisibility;
  questions: Question[];
  managerEmails: string[];
}

const STEPS = ["Basics", "Schedule", "Questions", "Managers", "Review"];

function toDatetimeLocal(ts: { toDate?: () => Date } | undefined): string {
  if (!ts?.toDate) return "";
  const d = ts.toDate();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function CreateApplication() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isClone = searchParams.get("clone") === "true";
  const isEdit = !!id && !isClone;
  usePageTitle(isEdit ? "Edit Application" : isClone ? "Clone Application" : "Create Application");

  const { data: existingApp, isLoading: appLoading } = useApplication(id ?? "");

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(!id);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);
  const [openPromptVisible, setOpenPromptVisible] = useState(false);
  const [data, setData] = useState<WizardData>({
    title: "",
    description: "",
    division: "",
    openDate: "",
    closeDate: "",
    visibility: "public",
    questions: [],
    managerEmails: [],
  });

  // Load existing application data for edit/clone
  useEffect(() => {
    if (!existingApp || initialized) return;

    setData({
      title: isClone ? `${existingApp.title} (Copy)` : existingApp.title,
      description: existingApp.description,
      division: existingApp.division,
      openDate: isClone ? "" : toDatetimeLocal(existingApp.openDate),
      closeDate: isClone ? "" : toDatetimeLocal(existingApp.closeDate),
      visibility: existingApp.visibility,
      questions: existingApp.questions.map((q) =>
        isClone ? { ...q, id: crypto.randomUUID() } : q,
      ),
      managerEmails: [],
    });
    setInitialized(true);
  }, [existingApp, initialized, isClone]);

  function update(partial: Partial<WizardData>) {
    setData((prev) => ({ ...prev, ...partial }));
  }

  function canAdvance(): boolean {
    switch (step) {
      case 0:
        return !!data.title.trim() && !!data.description.trim() && !!data.division;
      case 1:
        return !!data.openDate && !!data.closeDate && data.closeDate > data.openDate;
      case 2:
        return data.questions.length > 0 && data.questions.every((q) => q.text.trim());
      case 3:
        return true;
      default:
        return true;
    }
  }

  async function handleSave() {
    if (!user) return;
    setSubmitting(true);
    setError(null);

    try {
      const cleanedQuestions = data.questions.map((q) => ({
        id: q.id,
        type: q.type,
        text: q.text,
        required: q.required,
        order: q.order,
        ...(q.options != null && { options: q.options }),
      }));

      // Resolve new manager emails to UIDs
      const newManagerUids: string[] = [];
      for (const email of data.managerEmails) {
        const q = query(collection(db, "users"), where("email", "==", email));
        const snap = await getDocs(q);
        if (!snap.empty) {
          newManagerUids.push(snap.docs[0].id);
        }
        // If not found, skip — they haven't signed in yet
      }

      // Build managers array
      let managers: string[];
      if (isEdit && existingApp) {
        // Start with existing managers, add new ones, deduplicate
        const existing = new Set(existingApp.managers);
        // Check which existing managers were removed via the selector
        // For now, keep all existing + add new
        for (const uid of newManagerUids) existing.add(uid);
        managers = [...existing];
      } else {
        managers = [user.uid, ...newManagerUids];
      }

      const appData = {
        title: data.title.trim(),
        description: data.description.trim(),
        division: data.division,
        visibility: data.visibility,
        questions: cleanedQuestions,
        managers,
        openDate: Timestamp.fromDate(new Date(data.openDate)),
        closeDate: Timestamp.fromDate(new Date(data.closeDate)),
        updatedAt: serverTimestamp(),
      };

      if (isEdit && id) {
        await updateDoc(doc(db, "applications", id), appData);
        // If editing a draft, prompt to open it
        if (existingApp?.status === "draft") {
          setSavedDocId(id);
          setOpenPromptVisible(true);
        } else {
          navigate("/manage");
        }
      } else {
        const docRef = await addDoc(collection(db, "applications"), {
          ...appData,
          status: "draft",
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        });
        setSavedDocId(docRef.id);
        setOpenPromptVisible(true);
      }
    } catch (err) {
      console.error("Error saving application:", err);
      const msg = err instanceof Error ? err.message : "Unknown error";
      if (msg.includes("PERMISSION_DENIED")) {
        setError(
          "Permission denied. Make sure you're signed in with an @acmutd.co account and Firestore rules allow writes.",
        );
      } else {
        setError(`Failed to save application: ${msg}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (id && appLoading) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-2xl">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-6 h-64 rounded-xl" />
        </div>
      </PageContainer>
    );
  }

  const heading = isEdit ? "Edit Application" : isClone ? "Clone Application" : "Create Application";
  const saveLabel = isEdit ? "Save Changes" : "Create Application";

  return (
    <PageContainer>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold">{heading}</h1>

        {/* Progress dots */}
        <div className="mt-6 flex items-center justify-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <button
                onClick={() => (isEdit || i < step) && (setStep(i), window.scrollTo({ top: 0, behavior: "smooth" }))}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition ${
                  i === step
                    ? "bg-acm-gradient text-white"
                    : i < step
                      ? "bg-secondary text-foreground"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {!isEdit && i < step ? <Check className="h-3 w-3" /> : i + 1}
              </button>
              {i < STEPS.length - 1 && (
                <div
                  className={`h-px w-8 ${i < step ? "bg-foreground" : "bg-muted"}`}
                />
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {STEPS[step]}
        </p>

        {/* Step content */}
        <Card className="mt-6">
          <CardHeader>
            <CardAccentBar />
            <CardTitle>{STEPS[step]}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {step === 0 && (
              <>
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={data.title}
                    onChange={(e) => update({ title: e.target.value })}
                    placeholder="e.g., Join ACM Projects — Spring 2025"
                    maxLength={100}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={data.description}
                    onChange={(e) => update({ description: e.target.value })}
                    placeholder="What is this application for? What are you looking for?"
                    rows={4}
                    maxLength={2000}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Division</Label>
                  <Select
                    value={data.division}
                    onValueChange={(v) => update({ division: v as Division })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a division" />
                    </SelectTrigger>
                    <SelectContent>
                      {DIVISIONS.map((d) => (
                        <SelectItem key={d} value={d}>
                          {DIVISION_LABELS[d]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Open Date</Label>
                    <Input
                      type="datetime-local"
                      value={data.openDate}
                      onChange={(e) => update({ openDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Close Date</Label>
                    <Input
                      type="datetime-local"
                      value={data.closeDate}
                      onChange={(e) => update({ closeDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-md border border-border p-4">
                  <div>
                    <p className="text-sm font-medium">Private Application</p>
                    <p className="text-xs text-muted-foreground">
                      Only visible to members of your division
                    </p>
                  </div>
                  <Switch
                    checked={data.visibility === "private"}
                    onCheckedChange={(checked) =>
                      update({ visibility: checked ? "private" : "public" })
                    }
                  />
                </div>
              </>
            )}

            {step === 2 && (
              <QuestionBuilder
                questions={data.questions}
                onChange={(questions) => update({ questions })}
              />
            )}

            {step === 3 && (
              <ManagerSelector
                managerEmails={data.managerEmails}
                onChange={(emails) => update({ managerEmails: emails })}
                existingManagerUids={isEdit ? existingApp?.managers : undefined}
              />
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground">Title</p>
                  <p className="font-medium">{data.title}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Description</p>
                  <p className="text-sm">{data.description}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Division</p>
                    <p className="text-sm">
                      {data.division ? DIVISION_LABELS[data.division] : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Visibility</p>
                    <p className="text-sm capitalize">{data.visibility}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Opens</p>
                    <p className="text-sm">
                      {data.openDate
                        ? new Date(data.openDate).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Closes</p>
                    <p className="text-sm">
                      {data.closeDate
                        ? new Date(data.closeDate).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Questions ({data.questions.length})
                  </p>
                  <ol className="mt-1 space-y-1">
                    {data.questions.map((q, i) => (
                      <li key={q.id} className="text-sm">
                        {i + 1}. {q.text}{" "}
                        <span className="text-xs text-muted-foreground">
                          ({q.type.replace("_", " ")})
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error display */}
        {error && (
          <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Navigation */}
        <div className="mt-6 flex justify-between">
          <Button
            variant="secondary"
            onClick={() => { setStep((s) => s - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            disabled={step === 0}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              onClick={() => { setStep((s) => s + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              disabled={!canAdvance()}
            >
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSave} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saveLabel}
            </Button>
          )}
        </div>
      </div>

      {/* Open prompt — shown after creating a new application */}
      <Dialog open={openPromptVisible} onOpenChange={() => {}}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader className="items-center sm:text-center">
            <DialogTitle>Application created!</DialogTitle>
            <DialogDescription>
              Would you like to open it now so people can start applying, or save it as a draft for later?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            <Button
              variant="secondary"
              onClick={() => navigate("/manage")}
            >
              Save as Draft
            </Button>
            <Button
              onClick={async () => {
                if (savedDocId) {
                  await updateDoc(doc(db, "applications", savedDocId), {
                    status: "open",
                    updatedAt: serverTimestamp(),
                  });
                }
                navigate("/manage");
              }}
            >
              Open Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
