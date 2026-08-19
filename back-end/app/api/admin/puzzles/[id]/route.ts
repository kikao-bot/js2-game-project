import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth-guard";
import { UpdatePuzzleSchema } from "@/lib/schemas/puzzle";
import { z } from "zod";

// GET /api/admin/puzzles/[id]
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateRequest(req, "ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const { id } = await params;
    const puzzleId = Number(id);

    if (isNaN(puzzleId)) {
      return NextResponse.json(
        { success: false, error: "Invalid puzzle ID" },
        { status: 400 }
      );
    }

    const puzzle = await prisma.puzzle.findUnique({
      where: { id: puzzleId },
      include: {
        choices: { orderBy: { order: "asc" } },
        createdBy: { select: { id: true, username: true } },
      },
    });

    if (!puzzle) {
      return NextResponse.json(
        { success: false, error: "Puzzle not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: puzzle });
  } catch (error) {
    console.error("GET /api/admin/puzzles/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/puzzles/[id]
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateRequest(req, "ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const { id } = await params;
    const puzzleId = Number(id);

    if (isNaN(puzzleId)) {
      return NextResponse.json(
        { success: false, error: "Invalid puzzle ID" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const validated = UpdatePuzzleSchema.parse(body);

    const existing = await prisma.puzzle.findUnique({
      where: { id: puzzleId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Puzzle not found" },
        { status: 404 }
      );
    }

    // Transaction to update puzzle and re-create choices
    const updatedPuzzle = await prisma.$transaction(async (tx) => {
      if (validated.choices) {
        await tx.choice.deleteMany({
          where: { puzzleId },
        });
      }

      return tx.puzzle.update({
        where: { id: puzzleId },
        data: {
          ...(validated.title && { title: validated.title }),
          ...(validated.description !== undefined && { description: validated.description }),
          ...(validated.imageUrl !== undefined && { imageUrl: validated.imageUrl }),
          ...(validated.isActive !== undefined && { isActive: validated.isActive }),
          ...(validated.choices && {
            choices: {
              create: validated.choices.map((choice, idx) => ({
                text: choice.text,
                isCorrect: choice.isCorrect,
                order: choice.order ?? idx,
              })),
            },
          }),
        },
        include: {
          choices: { orderBy: { order: "asc" } },
        },
      });
    });

    return NextResponse.json({ success: true, data: updatedPuzzle });
  } catch (error) {
    console.error("PUT /api/admin/puzzles/[id] error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.flatten() },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to update puzzle" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/puzzles/[id]
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateRequest(req, "ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const { id } = await params;
    const puzzleId = Number(id);

    if (isNaN(puzzleId)) {
      return NextResponse.json(
        { success: false, error: "Invalid puzzle ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.puzzle.findUnique({
      where: { id: puzzleId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Puzzle not found" },
        { status: 404 }
      );
    }

    await prisma.puzzle.delete({
      where: { id: puzzleId },
    });

    return NextResponse.json({
      success: true,
      message: `Puzzle ${puzzleId} deleted successfully`,
    });
  } catch (error) {
    console.error("DELETE /api/admin/puzzles/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete puzzle" },
      { status: 500 }
    );
  }
}