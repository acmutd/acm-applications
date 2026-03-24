import {
  collection,
  doc,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Application, Submission, UserDocument } from "@/types";

function createConverter<T extends DocumentData>(): FirestoreDataConverter<T> {
  return {
    toFirestore(data: T): DocumentData {
      return data;
    },
    fromFirestore(
      snapshot: QueryDocumentSnapshot<DocumentData>,
      options?: SnapshotOptions,
    ): T {
      const data = snapshot.data(options);
      return { id: snapshot.id, ...data } as T;
    },
  };
}

const applicationConverter = createConverter<Application>();
const submissionConverter = createConverter<Submission>();
const userConverter = createConverter<UserDocument>();

export function getApplicationsCollection() {
  return collection(db, "applications").withConverter(applicationConverter);
}

export function getApplicationDoc(id: string) {
  return doc(db, "applications", id).withConverter(applicationConverter);
}

export function getSubmissionsCollection() {
  return collection(db, "submissions").withConverter(submissionConverter);
}

export function getSubmissionDoc(id: string) {
  return doc(db, "submissions", id).withConverter(submissionConverter);
}

export function getUsersCollection() {
  return collection(db, "users").withConverter(userConverter);
}

export function getUserDoc(uid: string) {
  return doc(db, "users", uid).withConverter(userConverter);
}
