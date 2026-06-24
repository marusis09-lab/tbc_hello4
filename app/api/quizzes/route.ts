import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { generateCode } from "@/lib/utils";
import { FieldValue } from "firebase-admin/firestore";

// GET /api/quizzes — list all quizzes (admin use)
export async function GET() {
  try {
    const db = getAdminDb();
    const snapshot = await db
      .collection("quizzes")
      .orderBy("createdAt", "desc")
      .get();

    const quizzes = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json(quizzes);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : "서버 오류";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/quizzes — create a new quiz
export async function POST(req: NextRequest) {
  try {
    const { title, description } = await req.json();

    if (!title?.trim()) {
      return NextResponse.json({ error: "제목을 입력해 주세요." }, { status: 400 });
    }

    const db = getAdminDb();

    // Generate a unique 6-char code
    let code = generateCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await db
        .collection("quizzes")
        .where("code", "==", code)
        .limit(1)
        .get();
      if (existing.empty) break;
      code = generateCode();
      attempts++;
    }

    const docRef = await db.collection("quizzes").add({
      title: title.trim(),
      description: description?.trim() || "",
      code,
      status: "draft",
      questionCount: 0,
      createdAt: FieldValue.serverTimestamp(),
    });

    const doc = await docRef.get();
    return NextResponse.json({ id: doc.id, ...doc.data() }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
