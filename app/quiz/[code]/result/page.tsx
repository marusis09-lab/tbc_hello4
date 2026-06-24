"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { CheckCircle, XCircle, Trophy, RotateCcw, BarChart2, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn, formatDuration } from "@/lib/utils";

const OPTION_LABELS = ["A", "B", "C", "D"];

interface ResultData {
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  results: Array<{
    questionId: string;
    prompt: string;
    options: string[];
    studentAnswer: number;
    correctIndex: number;
    correct: boolean;
    explanation: string;
  }>;
}

export default function ResultPage() {
  const { code } = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [result, setResult] = useState<ResultData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem(`result_${code}`);
    if (stored) {
      setResult(JSON.parse(stored));
    } else {
      // If no stored result, redirect back
      router.push("/");
    }
    setLoading(false);
  }, [code, router]);

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!result) return null;

  const { score, totalQuestions, totalTimeMs, results } = result;
  const percentage = Math.round((score / totalQuestions) * 100);

  const getScoreColor = () => {
    if (percentage >= 80) return "text-green-600";
    if (percentage >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBg = () => {
    if (percentage >= 80) return "from-green-50 to-emerald-50 border-green-200";
    if (percentage >= 60) return "from-yellow-50 to-amber-50 border-yellow-200";
    return "from-red-50 to-rose-50 border-red-200";
  };

  const getMessage = () => {
    if (percentage === 100) return "완벽합니다! 🎉";
    if (percentage >= 80) return "훌륭합니다!";
    if (percentage >= 60) return "잘 하셨습니다!";
    return "다음 번엔 더 잘하실 수 있을 거예요.";
  };

  return (
    <div className="min-h-dvh bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Score card */}
        <Card className={cn("bg-gradient-to-br border-2 mb-6 text-center", getScoreBg())}>
          <div className="flex items-center justify-center gap-2 mb-4">
            <Trophy className={cn("h-6 w-6", getScoreColor())} />
            <span className={cn("text-sm font-semibold", getScoreColor())}>결과</span>
          </div>
          <div className={cn("text-6xl font-black mb-1", getScoreColor())}>
            {percentage}
            <span className="text-2xl font-semibold">%</span>
          </div>
          <p className="text-slate-600 font-medium mb-1">
            {totalQuestions}문제 중 {score}문제 정답
          </p>
          <p className="text-slate-500 text-sm mb-4">소요시간: {formatDuration(totalTimeMs)}</p>
          <p className={cn("text-lg font-semibold", getScoreColor())}>{getMessage()}</p>
        </Card>

        {/* Action buttons */}
        <div className="flex gap-3 mb-6">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => router.push("/")}
          >
            <RotateCcw className="h-4 w-4" />
            홈으로
          </Button>
          <Button
            className="flex-1"
            onClick={() => router.push(`/quiz/${code}/leaderboard`)}
          >
            <BarChart2 className="h-4 w-4" />
            리더보드 보기
          </Button>
        </div>

        {/* Answers review */}
        <h2 className="font-semibold text-slate-900 mb-3">문제 해설</h2>
        <div className="space-y-4">
          {results.map((r, idx) => (
            <Card key={r.questionId} padding="sm">
              <div className="flex items-start gap-3 mb-3">
                <div
                  className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0",
                    r.correct ? "bg-green-100" : "bg-red-100"
                  )}
                >
                  {r.correct ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-500 mb-1">문제 {idx + 1}</p>
                  <p className="text-sm font-medium text-slate-900">{r.prompt}</p>
                </div>
              </div>
              <ul className="space-y-1.5 ml-10">
                {r.options.map((opt, oi) => (
                  <li
                    key={oi}
                    className={cn(
                      "flex items-center gap-2 text-sm rounded-lg px-2.5 py-1.5",
                      oi === r.correctIndex && "bg-green-50 text-green-800 font-medium",
                      oi === r.studentAnswer && oi !== r.correctIndex && "bg-red-50 text-red-700"
                    )}
                  >
                    <span
                      className={cn(
                        "w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0",
                        oi === r.correctIndex
                          ? "bg-green-500 text-white"
                          : oi === r.studentAnswer
                          ? "bg-red-400 text-white"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {OPTION_LABELS[oi]}
                    </span>
                    {opt}
                    {oi === r.studentAnswer && oi !== r.correctIndex && (
                      <span className="ml-auto text-xs text-red-500">내 답변</span>
                    )}
                    {oi === r.correctIndex && (
                      <span className="ml-auto text-xs text-green-600 font-medium">정답</span>
                    )}
                  </li>
                ))}
              </ul>
              {r.explanation && (
                <p className="text-xs text-slate-500 mt-3 ml-10 pl-2 border-l-2 border-slate-200">
                  {r.explanation}
                </p>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
