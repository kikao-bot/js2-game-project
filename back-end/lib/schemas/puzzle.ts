import { z } from "zod";

export const ChoiceSchema = z.object({
  id: z.number().int().optional(),
  text: z.string().trim().min(1, "Choice text cannot be empty").max(300, "Choice text is too long"),
  isCorrect: z.boolean().default(false),
  order: z.number().int().default(0),
});

export const CreatePuzzleSchema = z.object({
  title: z.string().trim().min(1, "Puzzle title is required").max(200, "Title is too long"),
  description: z.string().trim().max(2000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable().or(z.literal("")),
  isActive: z.boolean().default(true),
  choices: z
    .array(ChoiceSchema)
    .length(4, "A puzzle must have exactly 4 choices")
    .refine((choices) => choices.some((c) => c.isCorrect === true), {
      message: "At least one choice must be marked as correct",
    }),
});

export const UpdatePuzzleSchema = z.object({
  title: z.string().trim().min(1, "Puzzle title is required").max(200, "Title is too long").optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable().or(z.literal("")),
  isActive: z.boolean().optional(),
  choices: z
    .array(ChoiceSchema)
    .length(4, "A puzzle must have exactly 4 choices")
    .refine((choices) => choices.some((c) => c.isCorrect === true), {
      message: "At least one choice must be marked as correct",
    })
    .optional(),
});

export const SubmitAnswerSchema = z.object({
  selectedChoiceIds: z
    .array(z.number().int())
    .min(1, "Please select at least one choice"),
});

export type ChoiceInput = z.infer<typeof ChoiceSchema>;
export type CreatePuzzleInput = z.infer<typeof CreatePuzzleSchema>;
export type UpdatePuzzleInput = z.infer<typeof UpdatePuzzleSchema>;
export type SubmitAnswerInput = z.infer<typeof SubmitAnswerSchema>;