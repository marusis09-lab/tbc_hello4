import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

// POST /api/quizzes/[id]/publish — publish or unpublish a quiz
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { action } = await req.json(); // "publish" | "unpublish"

    const db = getAdminDb();
    const quizDoc = await db.collection("quizzes").doc(id).get();

    if (!quizDoc.exists) {
      return NextResponse.json({ error: "퀴즈를 찾을 수 없습니다." }, { status: 404 });
    }

    const data = quizDoc.data()!;

    if (action === "publish") {
      if (data.questionCount === 0) {
        return NextResponse.json(
          { error: "최소 1개 이상의 문제가 있어야 발행할 수 있습니다." },
          { status: 400 }
        );
      }
      await db.collection("quizzes").doc(id).update({ status: "published" });
    } else {
      await db.collection("quizzes").doc(id).update({ status: "draft" });
    }

    return NextResponse.json({ success: true, status: action === "publish" ? "published" : "draft" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
