"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle, BookOpen, Clock, CheckCircle, ChevronRight, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Toast } from "@/components/ui/Toast";
import Input from "@/components/ui/Input";
import type { Quiz } from "@/lib/types";

export default function AdminPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  async function loadQuizzes() {
    setLoading(true);
    try {
      const res = await fetch("/api/quizzes");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "서버 오류");
      setQuizzes(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "퀴즈 목록을 불러오지 못했습니다.",
        type: "error",
      });
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadQuizzes(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });
      if (!res.ok) throw new Error();
      setTitle("");
      setDescription("");
      setShowCreate(false);
      setToast({ message: "퀴즈가 생성되었습니다.", type: "success" });
      loadQuizzes();
    } catch {
      setToast({ message: "생성 중 오류가 발생했습니다.", type: "error" });
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.preventDefault();
    if (!confirm("이 퀴즈를 삭제하시겠습니까? 모든 문제와 참여 기록이 삭제됩니다.")) return;
    try {
      await fetch(`/api/quizzes/${id}`, { method: "DELETE" });
      setToast({ message: "퀴즈가 삭제되었습니다.", type: "success" });
      loadQuizzes();
    } catch {
      setToast({ message: "삭제 중 오류가 발생했습니다.", type: "error" });
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Top nav */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold text-slate-900">AI 퀴즈 관리자</span>
          </div>
          <Button onClick={() => setShowCreate(true)} size="sm">
            <PlusCircle className="h-4 w-4" />
            새 퀴즈
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Create quiz modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <Card className="w-full max-w-md shadow-xl">
              <h2 className="text-lg font-semibold text-slate-900 mb-5">새 퀴즈 만들기</h2>
              <form onSubmit={handleCreate} className="flex flex-col gap-4">
                <Input
                  label="퀴즈 제목"
                  placeholder="예: 2024 상반기 안전교육 퀴즈"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  autoFocus
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">설명 (선택)</label>
                  <textarea
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
                    rows={3}
                    placeholder="수강생에게 보여줄 퀴즈 설명"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>
                    취소
                  </Button>
                  <Button type="submit" loading={creating}>
                    만들기
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">퀴즈 목록</h1>
          <p className="text-slate-500 mt-1">총 {quizzes.length}개의 퀴즈</p>
        </div>

        {loading ? (
          <div className="grid gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-white rounded-xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : quizzes.length === 0 ? (
          <Card className="text-center py-16">
            <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">아직 퀴즈가 없습니다.</p>
            <p className="text-slate-400 text-sm mt-1">새 퀴즈 버튼으로 첫 퀴즈를 만들어 보세요.</p>
            <Button onClick={() => setShowCreate(true)} className="mt-6" variant="secondary">
              <PlusCircle className="h-4 w-4" />
              새 퀴즈 만들기
            </Button>
          </Card>
        ) : (
          <div className="grid gap-3">
            {quizzes.map((quiz) => (
              <Link key={quiz.id} href={`/admin/${quiz.id}`}>
                <Card
                  padding="sm"
                  className="hover:border-brand-300 hover:shadow-md transition-all duration-150 cursor-pointer group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="h-5 w-5 text-brand-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900 truncate">{quiz.title}</span>
                        <Badge variant={quiz.status === "published" ? "success" : "default"}>
                          {quiz.status === "published" ? (
                            <><CheckCircle className="h-3 w-3 mr-1" />발행됨</>
                          ) : (
                            <><Clock className="h-3 w-3 mr-1" />초안</>
                          )}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {quiz.questionCount}문제 · 참여코드: <span className="font-mono font-semibold text-brand-600">{quiz.code}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={(e) => handleDelete(quiz.id, e)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                        aria-label="퀴즈 삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-brand-500 transition-colors" />
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}
