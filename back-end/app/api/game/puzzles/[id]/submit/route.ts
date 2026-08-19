import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/jwt";
import { SubmitAnswerSchema } from "@/lib/schemas/puzzle";
import { z } from "zod";

// POST /api/game/puzzles/[id]/submit
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const puzzleId = Number(id);

    if (isNaN(puzzleId)) {
      return NextResponse.json(
        { success: false, error: "Invalid puzzle ID" },
        { status: 400 }
      );
    }

    let userId: number | null = null;
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const payload = verifyToken(token);
      if (payload) {
        userId = payload.userId;
      }
    }

    const body = await req.json();
    const validated = SubmitAnswerSchema.parse(body);

    const puzzle = await prisma.puzzle.findFirst({
      where: { id: puzzleId, isActive: true },
      include: {
        choices: true,
      },
    });

    if (!puzzle) {
      return NextResponse.json(
        { success: false, error: "Puzzle not found or inactive" },
        { status: 404 }
      );
    }

    // Inferred Types from prisma.puzzle query
    const correctChoices = puzzle.choices.filter((c) => c.isCorrect);
    const correctChoiceIds = new Set(correctChoices.map((c) => c.id));
    const selectedIds = new Set(validated.selectedChoiceIds);

    // Exact Match Logic
    const isCorrect =
      selectedIds.size === correctChoiceIds.size &&
      Array.from(selectedIds).every((id) => correctChoiceIds.has(id));

    await prisma.attempt.create({
      data: {
        puzzleId,
        userId,
        selectedChoiceIds: validated.selectedChoiceIds,
        isCorrect,
      },
    });

    return NextResponse.json({
      success: true,
      isCorrect,
      message: isCorrect
        ? "⚡ PERFECT CODE! You selected all correct choices!"
        : "❌ ACCESS DENIED! Incorrect combination of choices.",
      correctChoiceIds: Array.from(correctChoiceIds),
      totalCorrectRequired: correctChoiceIds.size,
      totalSelected: selectedIds.size,
    });
  } catch (error) {
    console.error("POST /api/game/puzzles/[id]/submit error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.flatten() },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to grade submission" },
      { status: 500 }
    );
  }
}