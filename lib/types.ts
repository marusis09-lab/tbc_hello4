import type { Timestamp } from "firebase/firestore";

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  code: string;
  status: "draft" | "published";
  questionCount: number;
  createdAt: Timestamp | Date;
}

export interface Material {
  id: string;
  filename: string;
  storagePath: string;
  extractedText: string;
  uploadedAt: Timestamp | Date;
}

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  order: number;
}

export interface QuestionPublic {
  id: string;
  prompt: string;
  options: string[];
  order: number;
}

export interface Attempt {
  id: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  answers: number[];
  completedAt: Timestamp | Date;
}

export interface AttemptWithDetails extends Attempt {
  questions: Question[];
}
