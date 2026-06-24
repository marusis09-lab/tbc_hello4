"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Trophy, Clock, RefreshCw, ArrowLeft, Medal } from "lucide-react";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn, formatDuration } from "@/lib/utils";

interface LeaderEntry {
  rank: number;
  studentName: string;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  completedAt: string | null;
}

const RANK_COLORS = [
  "from-yellow-400 to-amber-500",
  "from-slate-300 to-slate-400",
  "from-amber-600 to-orange-700",
];

const RANK_TEXT = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ quizTitle: string; entries: LeaderEntry[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch(`/api/quiz/${code}/leaderboard`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "리더보드를 불러오지 못했습니다.");
        return;
      }
      setData(json);
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [code]);

  useEffect(() => {
    fetchLeaderboard();
    // Poll every 15 seconds for near-real-time updates
    const interval = setInterval(() => fetchLeaderboard(), 15000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  const studentName = typeof window !== "undefined"
    ? sessionStorage.getItem("studentName")
    : null;

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">순위 불러오는 중...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-red-500 font-medium">{error}</p>
        <Button variant="secondary" onClick={() => { setLoading(true); setError(null); fetchLeaderboard(); }}>
          다시 시도
        </Button>
        <Button variant="ghost" onClick={() => router.push("/")}>홈으로</Button>
      </div>
    );
  }

  if (!data) return null;
  const { quizTitle, entries } = data;

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              aria-label="뒤로 가기"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-semibold text-slate-900 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                리더보드
              </h1>
              <p className="text-xs text-slate-500">{quizTitle}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchLeaderboard(true)}
            loading={refreshing}
          >
            <RefreshCw className="h-4 w-4" />
            새로고침
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {lastUpdated && (
          <p className="text-xs text-slate-400 text-right mb-4">
            마지막 업데이트: {lastUpdated.toLocaleTimeString("ko-KR")} · 15초마다 자동 갱신
          </p>
        )}

        {entries.length === 0 ? (
          <Card className="text-center py-12">
            <Trophy className="h-12 w-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">아직 참여자가 없습니다.</p>
            <p className="text-slate-400 text-sm mt-1">첫 번째 참여자가 되어 보세요!</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => {
              const isMe = studentName && entry.studentName === studentName;
              const isTop3 = entry.rank <= 3;

              return (
                <div
                  key={`${entry.studentName}-${entry.completedAt}`}
                  className={cn(
                    "rounded-xl border-2 overflow-hidden transition-all",
                    isMe ? "border-brand-400 shadow-md shadow-brand-100" : "border-transparent",
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center gap-4 px-4 py-3",
                      isTop3 ? "bg-white" : "bg-white",
                      isMe && "bg-brand-50"
                    )}
                  >
                    {/* Rank */}
                    <div className="flex-shrink-0 w-10 text-center">
                      {isTop3 ? (
                        <div
                          className={cn(
                            "w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-black text-lg shadow-sm",
                            RANK_COLORS[entry.rank - 1]
                          )}
                        >
                          {RANK_TEXT[entry.rank - 1]}
                        </div>
                      ) : (
                        <span className="text-slate-400 font-semibold text-sm">{entry.rank}위</span>
                      )}
                    </div>

                    {/* Name */}
                    <div className="flex-1 min-w-0">
                      <p className={cn("font-semibold truncate", isMe ? "text-brand-700" : "text-slate-900")}>
                        {entry.studentName}
                        {isMe && <span className="ml-1 text-xs font-normal text-brand-500">(나)</span>}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                        <Clock className="h-3 w-3" />
                        {formatDuration(entry.totalTimeMs)}
                      </div>
                    </div>

                    {/* Score */}
                    <div className="text-right flex-shrink-0">
                      <p className={cn("text-xl font-black", isTop3 ? "text-slate-900" : "text-slate-700")}>
                        {entry.score}
                        <span className="text-sm font-normal text-slate-400">/{entry.totalQuestions}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {Math.round((entry.score / entry.totalQuestions) * 100)}%
                      </p>
                    </div>
                  </div>

                  {/* Top 3 accent bar */}
                  {isTop3 && (
                    <div className={cn("h-1 bg-gradient-to-r", RANK_COLORS[entry.rank - 1])} />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-8 text-center">
          <Button variant="secondary" onClick={() => router.push("/")}>
            홈으로 돌아가기
          </Button>
        </div>
      </main>
    </div>
  );
}
