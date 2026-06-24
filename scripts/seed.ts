/**
 * Seed script: creates one sample published quiz with 5 questions.
 * Run: npm run seed
 * Requires: FIREBASE_SERVICE_ACCOUNT env var to be set in .env.local
 */

import * as dotenv from "dotenv";
import path from "path";

// Load .env.local
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

function getAdminApp() {
  if (getApps().length > 0) return getApps()[0];
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!sa) throw new Error("FIREBASE_SERVICE_ACCOUNT not set in .env.local");
  return initializeApp({ credential: cert(JSON.parse(sa)) });
}

async function seed() {
  getAdminApp();
  const db = getFirestore();

  console.log("🌱 Seeding sample quiz...");

  const quizRef = await db.collection("quizzes").add({
    title: "AI 기초 이해 퀴즈",
    description: "인공지능의 기본 개념을 테스트하는 샘플 퀴즈입니다.",
    code: "SAMPLE",
    status: "published",
    questionCount: 5,
    createdAt: FieldValue.serverTimestamp(),
  });

  const questions = [
    {
      prompt: "머신러닝에서 '과적합(Overfitting)'이란 무엇인가요?",
      options: [
        "모델이 학습 데이터에 너무 잘 맞아 새로운 데이터에서 성능이 떨어지는 현상",
        "모델이 학습 데이터를 충분히 학습하지 못한 현상",
        "데이터 전처리 과정에서 발생하는 오류",
        "모델의 파라미터가 너무 적어서 발생하는 문제",
      ],
      correctIndex: 0,
      explanation: "과적합은 모델이 학습 데이터의 노이즈까지 학습해 일반화 성능이 낮아지는 현상입니다.",
      order: 0,
    },
    {
      prompt: "딥러닝에서 활성화 함수(Activation Function)의 주요 역할은?",
      options: [
        "데이터를 정규화하기 위해",
        "신경망에 비선형성을 추가하기 위해",
        "가중치를 초기화하기 위해",
        "학습률을 조정하기 위해",
      ],
      correctIndex: 1,
      explanation: "활성화 함수는 비선형성을 추가해 복잡한 패턴을 학습할 수 있게 합니다.",
      order: 1,
    },
    {
      prompt: "자연어 처리(NLP)에서 '토큰화(Tokenization)'란?",
      options: [
        "문장을 감정별로 분류하는 작업",
        "텍스트를 단어나 서브워드 단위로 분리하는 작업",
        "문서를 벡터로 변환하는 작업",
        "언어 모델을 학습시키는 작업",
      ],
      correctIndex: 1,
      explanation: "토큰화는 텍스트를 처리 가능한 최소 단위(토큰)로 나누는 전처리 과정입니다.",
      order: 2,
    },
    {
      prompt: "강화학습(Reinforcement Learning)의 핵심 구성 요소가 아닌 것은?",
      options: ["에이전트(Agent)", "환경(Environment)", "보상(Reward)", "배치 정규화(Batch Normalization)"],
      correctIndex: 3,
      explanation: "배치 정규화는 딥러닝의 학습 기법으로 강화학습의 구성 요소가 아닙니다.",
      order: 3,
    },
    {
      prompt: "GPT, BERT 등 대형 언어 모델(LLM)의 기반이 되는 아키텍처는?",
      options: ["CNN (합성곱 신경망)", "RNN (순환 신경망)", "Transformer", "GAN (생성적 적대 신경망)"],
      correctIndex: 2,
      explanation: "Transformer는 Attention 메커니즘을 활용해 LLM의 기반이 된 핵심 아키텍처입니다.",
      order: 4,
    },
  ];

  const batch = db.batch();
  for (const q of questions) {
    const ref = quizRef.collection("questions").doc();
    batch.set(ref, { ...q, createdAt: FieldValue.serverTimestamp() });
  }
  await batch.commit();

  console.log(`✅ Quiz created: ID=${quizRef.id}, Code=SAMPLE`);
  console.log("   → 5 questions added.");
  console.log("\n수강생 접속: http://localhost:3000 → 참여코드: SAMPLE");
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });
