import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/game/puzzles/[id] - Get single active puzzle for gameplay
export async function GET(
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

    const puzzle = await prisma.puzzle.findFirst({
      where: { id: puzzleId, isActive: true },
      select: {
        id: true,
        title: true,
        description: true,
        imageUrl: true,
        createdAt: true,
        choices: {
          select: {
            id: true,
            text: true,
            order: true,
          },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!puzzle) {
      return NextResponse.json(
        { success: false, error: "Puzzle not found or inactive" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: puzzle });
  } catch (error) {
    console.error("GET /api/game/puzzles/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
