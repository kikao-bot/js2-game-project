import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/game/puzzles - List all active puzzles for players (HIDES isCorrect field)
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const page = parseInt(searchParams.get("page") || "1");

    const puzzles = await prisma.puzzle.findMany({
      where: { isActive: true },
      take: limit,
      skip: (page - 1) * limit,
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
            // DO NOT select isCorrect to prevent client-side answer cheating!
          },
          orderBy: { order: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: puzzles });
  } catch (error) {
    console.error("GET /api/game/puzzles error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
