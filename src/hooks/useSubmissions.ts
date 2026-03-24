import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getDocs,
  query,
  where,
  orderBy,
  addDoc,
  updateDoc,
  arrayUnion,
  collection,
  doc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getSubmissionDoc } from "@/lib/firestore";
import { getDoc } from "firebase/firestore";
import { useAuth } from "@/hooks/useAuth";
import type { Submission, SubmissionStatus, ReviewComment } from "@/types";

export function useSubmissions(applicationId: string) {
  return useQuery({
    queryKey: ["submissions", applicationId],
    queryFn: async (): Promise<Submission[]> => {
      const q = query(
        collection(db, "submissions"),
        where("applicationId", "==", applicationId),
      );
      const snapshot = await getDocs(q);
      const results = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Submission[];
      results.sort((a, b) => {
        const aTime = a.submittedAt?.toDate?.()?.getTime() ?? 0;
        const bTime = b.submittedAt?.toDate?.()?.getTime() ?? 0;
        return bTime - aTime;
      });
      return results;
    },
    enabled: !!applicationId,
  });
}

export function useSubmission(submissionId: string) {
  return useQuery({
    queryKey: ["submissions", "detail", submissionId],
    queryFn: async (): Promise<Submission | null> => {
      const ref = getSubmissionDoc(submissionId);
      const snapshot = await getDoc(ref);
      return snapshot.exists() ? snapshot.data() : null;
    },
    enabled: !!submissionId,
  });
}

export function useMySubmissions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["submissions", "mine", user?.uid],
    queryFn: async (): Promise<Submission[]> => {
      if (!user) return [];
      const q = query(
        collection(db, "submissions"),
        where("userId", "==", user.uid),
      );
      const snapshot = await getDocs(q);
      const results = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Submission[];
      results.sort((a, b) => {
        const aTime = a.submittedAt?.toDate?.()?.getTime() ?? 0;
        const bTime = b.submittedAt?.toDate?.()?.getTime() ?? 0;
        return bTime - aTime;
      });
      return results;
    },
    enabled: !!user,
  });
}

export function useCreateSubmission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      submission: Omit<Submission, "id" | "submittedAt">,
    ) => {
      // Strip undefined values from answers (Firestore rejects undefined)
      const cleanedAnswers = submission.answers.map((a) => ({
        questionId: a.questionId,
        value: a.value,
        ...(a.fileUrl != null && { fileUrl: a.fileUrl }),
      }));

      const docRef = await addDoc(collection(db, "submissions"), {
        applicationId: submission.applicationId,
        applicationTitle: submission.applicationTitle,
        applicationDivision: submission.applicationDivision,
        userId: submission.userId,
        userEmail: submission.userEmail,
        userName: submission.userName,
        status: submission.status,
        answers: cleanedAnswers,
        submittedAt: serverTimestamp(),
      });
      return docRef.id;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["submissions", variables.applicationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["submissions", "mine"],
      });
    },
  });
}

export function useUpdateSubmissionStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      submissionId,
      status,
      reviewedBy,
      reviewNotes,
    }: {
      submissionId: string;
      status: SubmissionStatus;
      reviewedBy: string;
      reviewNotes?: string;
    }) => {
      await updateDoc(doc(db, "submissions", submissionId), {
        status,
        reviewedBy,
        reviewedAt: serverTimestamp(),
        ...(reviewNotes !== undefined && { reviewNotes }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
    },
  });
}

export function useAddComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      submissionId,
      authorUid,
      authorName,
      text,
    }: {
      submissionId: string;
      authorUid: string;
      authorName: string;
      text: string;
    }) => {
      const comment: ReviewComment = {
        authorUid,
        authorName,
        text,
        createdAt: Timestamp.now(),
      };
      await updateDoc(doc(db, "submissions", submissionId), {
        comments: arrayUnion(comment),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
    },
  });
}
