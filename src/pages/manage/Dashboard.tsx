import { useState } from "react";
import { Link } from "react-router-dom";
import { doc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMyManagedApplications } from "@/hooks/useApplications";
import { useQueryClient } from "@tanstack/react-query";
import {
  DIVISION_LABELS,
  type ApplicationStatus,
  type Division,
} from "@/types";
import { Plus, Users, Calendar, Play, Square, Pencil, Copy, Trash2 } from "lucide-react";

const statusLabels: Record<ApplicationStatus, string> = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
  archived: "Archived",
};

const statusStyles: Record<ApplicationStatus, string> = {
  draft: "border-border text-muted-foreground",
  open: "border-green-500/30 bg-green-500/10 text-green-400",
  closed: "border-red-500/30 bg-red-500/10 text-red-400",
  archived: "border-border text-muted-foreground",
};

export function Dashboard() {
  usePageTitle("Manage Applications");
  const { data: applications, isLoading } = useMyManagedApplications();
  const queryClient = useQueryClient();
  const [confirmClose, setConfirmClose] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function toggleStatus(appId: string, currentStatus: ApplicationStatus) {
    // If closing an open app, show confirmation
    if (currentStatus === "open") {
      setConfirmClose(appId);
      return;
    }
    await doToggle(appId, currentStatus);
  }

  async function doToggle(appId: string, currentStatus: ApplicationStatus) {
    const newStatus: ApplicationStatus =
      currentStatus === "open" ? "closed" : "open";
    try {
      await updateDoc(doc(db, "applications", appId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    } catch (err) {
      console.error("Error updating status:", err);
    }
    setConfirmClose(null);
  }

  async function handleDelete(appId: string) {
    try {
      await deleteDoc(doc(db, "applications", appId));
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    } catch (err) {
      console.error("Error deleting application:", err);
    }
    setConfirmDelete(null);
  }

  function filterByStatus(status: ApplicationStatus | "all") {
    if (!applications) return [];
    if (status === "all") return applications;
    return applications.filter((a) => a.status === status);
  }

  return (
    <PageContainer>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Manage Applications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, manage, and review applications for your division.
          </p>
        </div>
        <Button asChild>
          <Link to="/manage/create">
            <Plus className="mr-2 h-4 w-4" />
            Create New
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : (
        <Tabs defaultValue="all" className="mt-6">
          <TabsList>
            <TabsTrigger value="all">
              All ({applications?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
            <TabsTrigger value="open">Open</TabsTrigger>
            <TabsTrigger value="closed">Closed</TabsTrigger>
          </TabsList>

          {(["all", "draft", "open", "closed"] as const).map((tab) => (
            <TabsContent key={tab} value={tab}>
              {filterByStatus(tab).length === 0 ? (
                <p className="mt-8 text-center text-muted-foreground">
                  {tab === "all"
                    ? "No applications yet. Create your first one!"
                    : `No ${tab} applications.`}
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {filterByStatus(tab).map((app) => {
                    const closeDate = app.closeDate?.toDate?.();
                    return (
                      <Card key={app.id}>
                        <CardHeader className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge division={app.division as Division}>
                                {DIVISION_LABELS[app.division]}
                              </Badge>
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] ${statusStyles[app.status]}`}
                              >
                                {statusLabels[app.status]}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {app.managers.length} manager
                                {app.managers.length !== 1 && "s"}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {closeDate
                                  ? `Closes ${closeDate.toLocaleDateString()}`
                                  : "No close date"}
                              </span>
                            </div>
                          </div>
                          <CardTitle>{app.title}</CardTitle>
                        </CardHeader>
                        <CardFooter className="flex-wrap gap-2">
                          {(app.status === "draft" || app.status === "closed") && (
                            <Button
                              size="sm"
                              onClick={() => toggleStatus(app.id, app.status)}
                            >
                              <Play className="mr-1 h-3 w-3" />
                              Open
                            </Button>
                          )}
                          {app.status === "open" && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => toggleStatus(app.id, app.status)}
                            >
                              <Square className="mr-1 h-3 w-3" />
                              Close
                            </Button>
                          )}
                          <Button asChild variant="secondary" size="sm">
                            <Link to={`/manage/${app.id}`}>
                              View Submissions
                            </Link>
                          </Button>
                          <Button asChild variant="secondary" size="sm">
                            <Link to={`/manage/${app.id}/edit`}>
                              <Pencil className="mr-1 h-3 w-3" />
                              Edit
                            </Link>
                          </Button>
                          <Button asChild variant="secondary" size="sm">
                            <Link to={`/manage/${app.id}/edit?clone=true`}>
                              <Copy className="mr-1 h-3 w-3" />
                              Clone
                            </Link>
                          </Button>
                          {(app.status === "draft" || app.status === "closed") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDelete(app.id)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </CardFooter>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
      {/* Confirm close dialog */}
      <Dialog open={confirmClose !== null} onOpenChange={(open) => !open && setConfirmClose(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close this application?</DialogTitle>
            <DialogDescription>
              New submissions will no longer be accepted. You can reopen it later.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmClose(null)}>
              Cancel
            </Button>
            <Button onClick={() => confirmClose && doToggle(confirmClose, "open")}>
              Close Application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm delete dialog */}
      <Dialog open={confirmDelete !== null} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this application?</DialogTitle>
            <DialogDescription>
              This will permanently delete the application and all its data. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => confirmDelete && handleDelete(confirmDelete)}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
