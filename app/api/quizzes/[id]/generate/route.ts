import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import OpenAI from "openai";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import https from "https";

// 60s on Hobby plan, up to 300s on Pro plan
export const maxDuration = 60;

// Inline Zod schema for question validation
const QuestionSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().optional(),
});

const QuestionsResponseSchema = z.object({
  questions: z.array(QuestionSchema),
});

// POST /api/quizzes/[id]/generate — generate questions from extracted materials
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { count = 5 } = await req.json();

    const db = getAdminDb();

    // Fetch all materials for this quiz
    const materialsSnap = await db
      .collection("quizzes")
      .doc(id)
      .collection("materials")
      .get();

    if (materialsSnap.empty) {
      return NextResponse.json(
        { error: "먼저 자료를 업로드해 주세요." },
        { status: 400 }
      );
    }

    // Concatenate extracted text (trim to fit context window ~12k chars per material)
    const combinedText = materialsSnap.docs
      .map((doc) => doc.data().extractedText as string)
      .join("\n\n---\n\n")
      .slice(0, 30000);

    // Disable keep-alive to prevent ERR_STREAM_PREMATURE_CLOSE on some networks
    const httpsAgent = new https.Agent({ keepAlive: false });
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      httpAgent: httpsAgent,
      maxRetries: 3,
      timeout: 120000, // 2 minutes
    });

    const systemPrompt = `당신은 교육 콘텐츠 기반으로 고품질 객관식 문제를 만드는 전문가입니다.
반드시 제공된 텍스트 내용에 기반해서만 문제를 출제하세요.
각 문제는 4개의 선택지를 가지며, 오직 하나의 정답만 있어야 합니다.
오답 선택지도 그럴듯하게 만들어 변별력을 높이세요.
문제와 선택지는 명확하고 간결하게 작성하세요.`;

    const userPrompt = `다음 교육 자료를 읽고, ${count}개의 객관식 문제를 JSON 형식으로 만들어 주세요.

[교육 자료]
${combinedText}

응답 형식:
{
  "questions": [
    {
      "prompt": "문제 텍스트",
      "options": ["선택지1", "선택지2", "선택지3", "선택지4"],
      "correctIndex": 0,
      "explanation": "정답 해설"
    }
  ]
}`;

    const response = await client.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new Error("AI 응답이 비어 있습니다.");

    const parsed = QuestionsResponseSchema.parse(JSON.parse(raw));

    // Get current question count for ordering
    const existingSnap = await db
      .collection("quizzes")
      .doc(id)
      .collection("questions")
      .get();
    let order = existingSnap.size;

    // Save questions to Firestore
    const batch = db.batch();
    const savedIds: string[] = [];

    for (const q of parsed.questions) {
      const ref = db.collection("quizzes").doc(id).collection("questions").doc();
      batch.set(ref, {
        ...q,
        order: order++,
        createdAt: FieldValue.serverTimestamp(),
      });
      savedIds.push(ref.id);
    }

    // Update questionCount
    const quizRef = db.collection("quizzes").doc(id);
    batch.update(quizRef, {
      questionCount: FieldValue.increment(parsed.questions.length),
    });

    await batch.commit();

    return NextResponse.json({
      generated: parsed.questions.length,
      questions: parsed.questions.map((q, i) => ({ id: savedIds[i], ...q })),
    });
  } catch (err) {
    console.error(err);
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
