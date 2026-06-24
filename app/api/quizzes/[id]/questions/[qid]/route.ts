import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// PATCH /api/quizzes/[id]/questions/[qid]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; qid: string }> }
) {
  try {
    const { id, qid } = await params;
    const body = await req.json();

    const allowed = ["prompt", "options", "correctIndex", "explanation"];
    const updates: Record<string, unknown> = {};
    for (const key of allowed) {
      if (key in body) updates[key] = body[key];
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "수정할 내용이 없습니다." }, { status: 400 });
    }

    const db = getAdminDb();
    await db
      .collection("quizzes")
      .doc(id)
      .collection("questions")
      .doc(qid)
      .update(updates);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}

// DELETE /api/quizzes/[id]/questions/[qid]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; qid: string }> }
) {
  try {
    const { id, qid } = await params;
    const db = getAdminDb();

    await db
      .collection("quizzes")
      .doc(id)
      .collection("questions")
      .doc(qid)
      .delete();

    // Decrement questionCount
    await db
      .collection("quizzes")
      .doc(id)
      .update({ questionCount: FieldValue.increment(-1) });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
