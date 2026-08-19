/**
 * Shared TypeScript types for the Multiple Choice Puzzle system.
 * Mirrors the backend API response shapes (see back-end/app/api).
 */

export interface ChoiceAdmin {
  id: number;
  text: string;
  isCorrect: boolean;
  order: number;
  createdAt?: string;
}

export interface ChoiceGame {
  id: number;
  text: string;
  order: number;
}

export interface PuzzleAdmin {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdById: number | null;
  createdAt: string;
  updatedAt: string;
  choices: ChoiceAdmin[];
  createdBy?: { id: number; username: string } | null;
}

export interface PuzzleGame {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  createdAt?: string;
  choices: ChoiceGame[];
}

export interface SubmitResult {
  success: boolean;
  isCorrect: boolean;
  message: string;
  correctChoiceIds: number[];
  totalCorrectRequired: number;
  totalSelected: number;
}

export interface ApiListResponse<T> {
  success: boolean;
  data: T[];
}

export interface ApiItemResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiMessageResponse {
  success: boolean;
  message?: string;
  error?: unknown;
}

/** Payload sent to POST/PUT /api/admin/puzzles */
export interface PuzzlePayload {
  title: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  choices: {
    text: string;
    isCorrect: boolean;
    order: number;
  }[];
}

/** Payload sent to POST /api/game/puzzles/[id]/submit */
export interface SubmitPayload {
  selectedChoiceIds: number[];
}
