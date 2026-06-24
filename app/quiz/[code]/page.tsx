"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { CheckCircle, ChevronLeft, ChevronRight, Clock, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface QuestionPublic {
  id: string;
  prompt: string;
  options: string[];
  order: number;
}

const OPTION_LABELS = ["A", "B", "C", "D"];

export default function QuizPage() {
  const { code } = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const studentName = searchParams.get("name") || sessionStorage?.getItem("studentName") || "수강생";

  const [quiz, setQuiz] = useState<{ quizId: string; title: string; description?: string; questions: QuestionPublic[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startTime = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    async function loadQuiz() {
      try {
        const res = await fetch(`/api/quiz/${code}/questions`);
        if (!res.ok) {
          router.push("/");
          return;
        }
        const data = await res.json();
        setQuiz(data);
        setAnswers(new Array(data.questions.length).fill(undefined));
        startTime.current = Date.now();
        timerRef.current = setInterval(() => {
          setElapsed(Math.floor((Date.now() - startTime.current) / 1000));
        }, 1000);
      } catch {
        router.push("/");
      } finally {
        setLoading(false);
      }
    }
    loadQuiz();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [code, router]);

  function handleSelect(optionIndex: number) {
    setAnswers((prev) => {
      const next = [...prev];
      next[current] = optionIndex;
      return next;
    });
  }

  async function handleSubmit() {
    if (!quiz) return;
    const unanswered = answers.filter((a) => a === undefined).length;
    if (unanswered > 0) {
      if (!confirm(`${unanswered}개의 문제가 미답입니다. 그래도 제출하시겠습니까?`)) return;
    }

    if (timerRef.current) clearInterval(timerRef.current);
    const totalTimeMs = Date.now() - startTime.current;

    setSubmitting(true);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizCode: code,
          studentName,
          answers: answers.map((a) => (a === undefined ? -1 : a)),
          totalTimeMs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      sessionStorage.setItem(`result_${code}`, JSON.stringify(data));
      router.push(`/quiz/${code}/result?attemptId=${data.attemptId}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "제출 오류가 발생했습니다.");
      setSubmitting(false);
    }
  }

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  const answeredCount = answers.filter((a) => a !== undefined).length;

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>퀴즈 불러오는 중...</span>
        </div>
      </div>
    );
  }

  if (!quiz) return null;
  const question = quiz.questions[current];
  const total = quiz.questions.length;

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 truncate">
              {studentName} · {quiz.title}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="flex gap-0.5">
                {quiz.questions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrent(i)}
                    className={cn(
                      "w-3 h-3 rounded-sm transition-colors",
                      i === current
                        ? "bg-brand-600"
                        : answers[i] !== undefined
                        ? "bg-brand-300"
                        : "bg-slate-200"
                    )}
                    aria-label={`${i + 1}번 문제`}
                  />
                ))}
              </div>
              <span className="text-xs text-slate-500">{answeredCount}/{total}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 flex-shrink-0 bg-slate-50 rounded-lg px-3 py-1.5">
            <Clock className="h-4 w-4" />
            <span className="font-mono text-sm font-semibold">{formatTime(elapsed)}</span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-slate-100">
          <div
            className="h-1 bg-brand-600 transition-all duration-300"
            style={{ width: `${((current + 1) / total) * 100}%` }}
          />
        </div>
      </header>

      {/* Question */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-xs font-semibold text-brand-600 uppercase tracking-wide">
            문제 {current + 1} / {total}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-slate-900 mb-6 leading-relaxed">
          {question.prompt}
        </h2>

        <div className="space-y-3">
          {question.options.map((opt, oi) => (
            <button
              key={oi}
              onClick={() => handleSelect(oi)}
              className={cn(
                "w-full flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition-all duration-150 active:scale-[0.99]",
                answers[current] === oi
                  ? "border-brand-500 bg-brand-50 text-brand-900"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <span
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-colors",
                  answers[current] === oi
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 text-slate-500"
                )}
              >
                {OPTION_LABELS[oi]}
              </span>
              <span className="text-sm font-medium">{opt}</span>
              {answers[current] === oi && (
                <CheckCircle className="h-4 w-4 text-brand-600 ml-auto flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
      </main>

      {/* Navigation */}
      <footer className="bg-white border-t border-slate-200 sticky bottom-0">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
          >
            <ChevronLeft className="h-4 w-4" /> 이전
          </Button>

          {current < total - 1 ? (
            <Button
              size="sm"
              onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}
            >
              다음 <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleSubmit}
              loading={submitting}
              className="bg-green-600 hover:bg-green-700 focus:ring-green-500"
            >
              <CheckCircle className="h-4 w-4" /> 제출하기
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}
