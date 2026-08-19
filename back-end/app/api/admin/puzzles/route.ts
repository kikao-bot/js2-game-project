import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/auth-guard";
import { CreatePuzzleSchema } from "@/lib/schemas/puzzle";
import { z } from "zod";

// GET /api/admin/puzzles - List all puzzles (admin only, includes isCorrect)
export async function GET(req: Request) {
  const auth = authenticateRequest(req, "ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const puzzles = await prisma.puzzle.findMany({
      include: {
        choices: {
          orderBy: { order: "asc" },
        },
        createdBy: {
          select: { id: true, username: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: puzzles });
  } catch (error) {
    console.error("GET /api/admin/puzzles error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// POST /api/admin/puzzles - Create new puzzle with 4 choices
export async function POST(req: Request) {
  const auth = authenticateRequest(req, "ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const validated = CreatePuzzleSchema.parse(body);

    const puzzle = await prisma.puzzle.create({
      data: {
        title: validated.title,
        description: validated.description || null,
        imageUrl: validated.imageUrl || null,
        isActive: validated.isActive ?? true,
        createdById: auth.user.userId,
        choices: {
          create: validated.choices.map((choice, index) => ({
            text: choice.text,
            isCorrect: choice.isCorrect,
            order: choice.order ?? index,
          })),
        },
      },
      include: {
        choices: {
          orderBy: { order: "asc" },
        },
      },
    });

    return NextResponse.json({ success: true, data: puzzle }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/puzzles error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.flatten() },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to create puzzle" },
      { status: 500 }
    );
  }
}
