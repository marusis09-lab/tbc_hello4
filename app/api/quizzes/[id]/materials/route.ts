import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

async function extractText(buffer: Buffer, filename: string): Promise<string> {
  const ext = filename.split(".").pop()?.toLowerCase() || "";

  if (ext === "pdf") {
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(buffer);
    return data.text;
  }

  if (ext === "docx" || ext === "doc") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  // Plain text / markdown
  return buffer.toString("utf-8");
}

// POST /api/quizzes/[id]/materials — upload a file
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "파일을 선택해 주세요." }, { status: 400 });
    }

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
      "text/markdown",
    ];
    const allowedExts = ["pdf", "docx", "doc", "txt", "md"];
    const ext = file.name.split(".").pop()?.toLowerCase() || "";

    if (!allowedExts.includes(ext) && !allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "PDF, Word, TXT, MD 파일만 업로드 가능합니다." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Extract text
    const extractedText = await extractText(buffer, file.name);
    if (!extractedText.trim()) {
      return NextResponse.json(
        { error: "파일에서 텍스트를 추출할 수 없습니다." },
        { status: 422 }
      );
    }

    const db = getAdminDb();

    // Storage upload is best-effort — core functionality only needs extractedText
    let storagePath = "";
    try {
      const { getAdminStorage } = await import("@/lib/firebase-admin");
      const storage = getAdminStorage();
      storagePath = `quizzes/${id}/materials/${Date.now()}_${file.name}`;
      const bucket = storage.bucket();
      await bucket.file(storagePath).save(buffer, {
        contentType: file.type || "application/octet-stream",
      });
    } catch (storageErr) {
      console.warn("Storage upload skipped (non-fatal):", storageErr);
      storagePath = "";
    }

    // Save metadata + extracted text to Firestore
    const docRef = await db
      .collection("quizzes")
      .doc(id)
      .collection("materials")
      .add({
        filename: file.name,
        storagePath,
        extractedText: extractedText.slice(0, 50000),
        uploadedAt: FieldValue.serverTimestamp(),
      });

    const doc = await docRef.get();
    return NextResponse.json({ id: doc.id, ...doc.data() }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}

// GET /api/quizzes/[id]/materials — list materials
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = getAdminDb();
    const snapshot = await db
      .collection("quizzes")
      .doc(id)
      .collection("materials")
      .orderBy("uploadedAt", "asc")
      .get();

    const materials = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        filename: data.filename,
        storagePath: data.storagePath,
        uploadedAt: data.uploadedAt,
        textLength: (data.extractedText as string)?.length || 0,
      };
    });

    return NextResponse.json(materials);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
