import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

// GET /api/quiz/[code]/leaderboard — top attempts sorted by score then time
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const db = getAdminDb();

    const quizSnap = await db
      .collection("quizzes")
      .where("code", "==", code.toUpperCase())
      .where("status", "==", "published")
      .limit(1)
      .get();

    if (quizSnap.empty) {
      return NextResponse.json({ error: "퀴즈를 찾을 수 없습니다." }, { status: 404 });
    }

    const quizDoc = quizSnap.docs[0];

    // Fetch all attempts and sort in-memory (avoids composite index requirement)
    const attemptsSnap = await db
      .collection("quizzes")
      .doc(quizDoc.id)
      .collection("attempts")
      .get();

    const entries = attemptsSnap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          studentName: d.studentName as string,
          score: d.score as number,
          totalQuestions: d.totalQuestions as number,
          totalTimeMs: d.totalTimeMs as number,
          completedAt: d.completedAt?.toDate?.()?.toISOString() || null,
        };
      })
      .sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs)
      .slice(0, 50)
      .map((entry, i) => ({ rank: i + 1, ...entry }));

    return NextResponse.json({
      quizTitle: quizDoc.data().title,
      entries,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
