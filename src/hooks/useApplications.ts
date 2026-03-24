import { useQuery } from "@tanstack/react-query";
import {
  getDocs,
  query,
  where,
  collection,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getApplicationDoc } from "@/lib/firestore";
import { getDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/useAuth";
import type { Application, Division } from "@/types";

interface ApplicationFilters {
  division?: Division | null;
}

export function useApplications(filters?: ApplicationFilters) {
  const { user, isInternal } = useAuth();

  return useQuery({
    queryKey: ["applications", filters?.division, isInternal, user?.uid],
    queryFn: async (): Promise<Application[]> => {
      // Simple single-field query to avoid needing composite indexes.
      // Filter visibility and division client-side.
      const q = query(
        collection(db, "applications"),
        where("status", "==", "open"),
      );
      const snapshot = await getDocs(q);

      let results = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Application[];

      // Non-internal or unauthenticated users only see public apps
      if (!user || !isInternal) {
        results = results.filter((app) => app.visibility === "public");
      }

      // Division filter
      if (filters?.division) {
        results = results.filter((app) => app.division === filters.division);
      }

      // Sort by close date descending
      results.sort((a, b) => {
        const aTime = a.closeDate?.toDate?.()?.getTime() ?? 0;
        const bTime = b.closeDate?.toDate?.()?.getTime() ?? 0;
        return bTime - aTime;
      });

      return results;
    },
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: ["applications", id],
    queryFn: async (): Promise<Application | null> => {
      const ref = getApplicationDoc(id);
      const snapshot = await getDoc(ref);
      return snapshot.exists() ? snapshot.data() : null;
    },
    enabled: !!id,
  });
}

export function useMyManagedApplications() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["applications", "managed", user?.uid],
    queryFn: async (): Promise<Application[]> => {
      if (!user) return [];
      const q = query(
        collection(db, "applications"),
        where("managers", "array-contains", user.uid),
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Application[];
    },
    enabled: !!user,
  });
}
