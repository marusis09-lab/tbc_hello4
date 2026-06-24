import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

// GET /api/quiz/[code]/questions — public: questions WITHOUT correctIndex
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

    const questionsSnap = await db
      .collection("quizzes")
      .doc(quizDoc.id)
      .collection("questions")
      .orderBy("order", "asc")
      .get();

    const questions = questionsSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        prompt: d.prompt as string,
        options: d.options as string[],
        order: d.order as number,
      };
    });

    return NextResponse.json({
      quizId: quizDoc.id,
      title: quizDoc.data().title,
      description: quizDoc.data().description,
      questions,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
