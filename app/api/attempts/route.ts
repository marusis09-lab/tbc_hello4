import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// POST /api/attempts — submit answers and score
export async function POST(req: NextRequest) {
  try {
    const { quizCode, studentName, answers, totalTimeMs } = await req.json();

    if (!quizCode || !studentName || !Array.isArray(answers)) {
      return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
    }

    const db = getAdminDb();

    // Find quiz by code
    const quizSnap = await db
      .collection("quizzes")
      .where("code", "==", quizCode)
      .where("status", "==", "published")
      .limit(1)
      .get();

    if (quizSnap.empty) {
      return NextResponse.json({ error: "퀴즈를 찾을 수 없습니다." }, { status: 404 });
    }

    const quizDoc = quizSnap.docs[0];
    const quizId = quizDoc.id;

    // Fetch questions (with correctIndex — server only)
    const questionsSnap = await db
      .collection("quizzes")
      .doc(quizId)
      .collection("questions")
      .orderBy("order", "asc")
      .get();

    const questions = questionsSnap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Array<{ id: string; correctIndex: number; prompt: string; options: string[]; explanation?: string }>;

    // Score
    let score = 0;
    const results = questions.map((q, i) => {
      const studentAnswer = answers[i] ?? -1;
      const correct = studentAnswer === q.correctIndex;
      if (correct) score++;
      return {
        questionId: q.id,
        prompt: q.prompt,
        options: q.options,
        studentAnswer,
        correctIndex: q.correctIndex,
        correct,
        explanation: q.explanation || "",
      };
    });

    // Save attempt
    const attemptRef = await db
      .collection("quizzes")
      .doc(quizId)
      .collection("attempts")
      .add({
        studentName,
        score,
        totalQuestions: questions.length,
        totalTimeMs: totalTimeMs || 0,
        answers,
        completedAt: FieldValue.serverTimestamp(),
      });

    const attemptDoc = await attemptRef.get();

    return NextResponse.json({
      attemptId: attemptDoc.id,
      quizId,
      score,
      totalQuestions: questions.length,
      totalTimeMs,
      results,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
