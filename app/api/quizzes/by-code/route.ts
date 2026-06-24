import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

// GET /api/quizzes/by-code?code=ABC123
export async function GET(req: NextRequest) {
  try {
    const code = req.nextUrl.searchParams.get("code")?.toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "코드를 입력해 주세요." }, { status: 400 });
    }

    const db = getAdminDb();
    const snapshot = await db
      .collection("quizzes")
      .where("code", "==", code)
      .where("status", "==", "published")
      .limit(1)
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ error: "유효하지 않은 참여 코드입니다." }, { status: 404 });
    }

    const doc = snapshot.docs[0];
    const data = doc.data();

    return NextResponse.json({
      id: doc.id,
      code: data.code,
      title: data.title,
      description: data.description,
      questionCount: data.questionCount,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
