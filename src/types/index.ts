import type { Timestamp } from "firebase/firestore";

// --- Enums / Unions ---

export type Division =
  | "acm"
  | "media"
  | "research"
  | "education"
  | "projects"
  | "development"
  | "community"
  | "hackutd"
  | "industry";

export type QuestionType =
  | "free_response"
  | "multiple_choice"
  | "checkbox"
  | "scale_1_10"
  | "link"
  | "file_upload"
  | "text_section";

export type ApplicationStatus = "draft" | "open" | "closed" | "archived";
export type ApplicationVisibility = "public" | "private";
export type SubmissionStatus =
  | "submitted"
  | "under_review"
  | "accepted"
  | "rejected";

// --- Documents ---

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  required: boolean;
  options?: string[];
  order: number;
}

export interface Application {
  id: string;
  title: string;
  description: string;
  division: Division;
  visibility: ApplicationVisibility;
  status: ApplicationStatus;
  createdBy: string;
  managers: string[];
  questions: Question[];
  openDate: Timestamp;
  closeDate: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Answer {
  questionId: string;
  value: string;
  fileUrl?: string;
}

export interface ReviewComment {
  authorUid: string;
  authorName: string;
  text: string;
  createdAt: Timestamp;
}

export interface Submission {
  id: string;
  applicationId: string;
  applicationTitle: string;
  applicationDivision: Division;
  userId: string;
  userEmail: string;
  userName: string;
  status: SubmissionStatus;
  answers: Answer[];
  submittedAt: Timestamp;
  reviewedBy?: string;
  reviewedAt?: Timestamp;
  reviewNotes?: string;
  comments?: ReviewComment[];
}

export interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  isInternal: boolean;
  division: Division | null;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}

// --- Division display names ---

export const DIVISION_LABELS: Record<Division, string> = {
  acm: "ACM",
  media: "Media",
  research: "Research",
  education: "Education",
  projects: "Projects",
  development: "Development",
  community: "Community",
  hackutd: "HackUTD",
  industry: "Industry",
};

export const DIVISIONS: Division[] = [
  "acm",
  "media",
  "research",
  "education",
  "projects",
  "development",
  "community",
  "hackutd",
  "industry",
];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  free_response: "Free Response",
  multiple_choice: "Multiple Choice",
  checkbox: "Checkbox (Select Multiple)",
  scale_1_10: "Scale (1-10)",
  link: "Link / URL",
  file_upload: "File Upload",
  text_section: "Text Section",
};
