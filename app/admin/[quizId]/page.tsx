"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  Sparkles,
  CheckCircle,
  Clock,
  Trash2,
  Pencil,
  FileText,
  Share2,
  Copy,
  ChevronDown,
  ChevronUp,
  BookOpen,
  X,
  Check,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Toast } from "@/components/ui/Toast";
import type { Quiz, Question, Material } from "@/lib/types";

type MaterialListItem = Omit<Material, "extractedText"> & { textLength: number };

const OPTION_LABELS = ["A", "B", "C", "D"];

export default function AdminQuizDetailPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const router = useRouter();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [materials, setMaterials] = useState<MaterialListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [generateCount, setGenerateCount] = useState(5);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Question>>({});
  const [showCode, setShowCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [quizRes, qRes, mRes] = await Promise.all([
        fetch(`/api/quizzes/${quizId}`),
        fetch(`/api/quizzes/${quizId}/questions`),
        fetch(`/api/quizzes/${quizId}/materials`),
      ]);
      const quizData = await quizRes.json();
      const qData = await qRes.json();
      const mData = await mRes.json();

      if (!quizRes.ok) throw new Error(quizData.error || "퀴즈를 불러오지 못했습니다.");
      setQuiz(quizData);
      setQuestions(Array.isArray(qData) ? qData : []);
      setMaterials(Array.isArray(mData) ? mData : []);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "데이터를 불러오지 못했습니다.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, [quizId]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/quizzes/${quizId}/materials`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      setToast({ message: `"${file.name}" 업로드 완료`, type: "success" });
      loadAll();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "업로드 오류", type: "error" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: generateCount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setToast({ message: `${data.generated}개의 문제가 생성되었습니다.`, type: "success" });
      loadAll();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "생성 오류", type: "error" });
    } finally {
      setGenerating(false);
    }
  }

  async function handlePublish() {
    if (!quiz) return;
    const action = quiz.status === "published" ? "unpublish" : "publish";
    setPublishing(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setQuiz((prev) => prev ? { ...prev, status: data.status } : prev);
      setToast({
        message: action === "publish" ? "퀴즈가 발행되었습니다!" : "퀴즈가 초안으로 전환되었습니다.",
        type: "success",
      });
      if (action === "publish") setShowCode(true);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "발행 오류", type: "error" });
    } finally {
      setPublishing(false);
    }
  }

  async function handleDeleteQuestion(qid: string) {
    if (!confirm("이 문제를 삭제하시겠습니까?")) return;
    try {
      await fetch(`/api/quizzes/${quizId}/questions/${qid}`, { method: "DELETE" });
      setQuestions((prev) => prev.filter((q) => q.id !== qid));
      setQuiz((prev) => prev ? { ...prev, questionCount: prev.questionCount - 1 } : prev);
      setToast({ message: "문제가 삭제되었습니다.", type: "success" });
    } catch {
      setToast({ message: "삭제 오류", type: "error" });
    }
  }

  function startEdit(q: Question) {
    setEditingId(q.id);
    setEditForm({ prompt: q.prompt, options: [...q.options], correctIndex: q.correctIndex, explanation: q.explanation });
  }

  async function saveEdit(qid: string) {
    try {
      const res = await fetch(`/api/quizzes/${quizId}/questions/${qid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error();
      setQuestions((prev) =>
        prev.map((q) => (q.id === qid ? { ...q, ...editForm } as Question : q))
      );
      setEditingId(null);
      setToast({ message: "문제가 수정되었습니다.", type: "success" });
    } catch {
      setToast({ message: "수정 오류", type: "error" });
    }
  }

  function copyCode() {
    if (!quiz) return;
    navigator.clipboard.writeText(quiz.code);
    setToast({ message: "참여 코드가 복사되었습니다!", type: "success" });
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">불러오는 중...</div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500">퀴즈를 찾을 수 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => router.push("/admin")}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors flex-shrink-0"
              aria-label="뒤로 가기"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-semibold text-slate-900 truncate">{quiz.title}</h1>
              <p className="text-xs text-slate-500">
                참여코드: <span className="font-mono font-bold text-brand-600">{quiz.code}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge variant={quiz.status === "published" ? "success" : "default"}>
              {quiz.status === "published" ? "발행됨" : "초안"}
            </Badge>
            <Button
              onClick={handlePublish}
              loading={publishing}
              variant={quiz.status === "published" ? "secondary" : "primary"}
              size="sm"
            >
              {quiz.status === "published" ? "발행 취소" : "발행하기"}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid gap-6">
        {/* Participation code banner */}
        {quiz.status === "published" && (
          <Card className="bg-brand-600 border-brand-600 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Share2 className="h-5 w-5 flex-shrink-0" />
                <div>
                  <p className="font-semibold">퀴즈가 발행되었습니다!</p>
                  <p className="text-brand-200 text-sm">수강생에게 참여 코드를 공유하세요.</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-mono font-bold tracking-widest bg-white/20 rounded-lg px-4 py-2">
                  {quiz.code}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={copyCode}
                  className="bg-white/20 border-white/30 text-white hover:bg-white/30"
                >
                  <Copy className="h-4 w-4" />
                  복사
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Materials & Generate */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <FileText className="h-4 w-4 text-brand-600" />
              학습 자료 ({materials.length}개)
            </h2>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt,.md"
                onChange={handleUpload}
                className="hidden"
                id="file-upload"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                loading={uploading}
              >
                <Upload className="h-4 w-4" />
                파일 업로드
              </Button>
            </div>
          </div>

          {materials.length === 0 ? (
            <div
              className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center cursor-pointer hover:border-brand-300 hover:bg-brand-50/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-500">클릭 또는 드래그로 파일 업로드</p>
              <p className="text-xs text-slate-400 mt-1">PDF, Word, TXT, MD 지원</p>
            </div>
          ) : (
            <ul className="space-y-2 mb-4">
              {materials.map((m) => (
                <li key={m.id} className="flex items-center gap-3 text-sm text-slate-700 bg-slate-50 rounded-lg px-3 py-2.5">
                  <FileText className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span className="flex-1 truncate">{m.filename}</span>
                  <span className="text-xs text-slate-400 flex-shrink-0">{(m.textLength / 1000).toFixed(1)}k 문자</span>
                </li>
              ))}
            </ul>
          )}

          {/* Generate questions */}
          {materials.length > 0 && (
            <div className="border-t border-slate-100 pt-4 flex items-center gap-3 flex-wrap">
              <span className="text-sm text-slate-600 font-medium">AI 문제 생성:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setGenerateCount(Math.max(1, generateCount - 1))}
                  className="w-7 h-7 rounded border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-colors"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-semibold text-slate-900">{generateCount}</span>
                <button
                  onClick={() => setGenerateCount(Math.min(20, generateCount + 1))}
                  className="w-7 h-7 rounded border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-colors"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
              </div>
              <span className="text-sm text-slate-400">문제</span>
              <Button
                size="sm"
                onClick={handleGenerate}
                loading={generating}
                className="ml-auto"
              >
                <Sparkles className="h-4 w-4" />
                생성하기
              </Button>
            </div>
          )}
        </Card>

        {/* Questions list */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-brand-600" />
              문제 목록 ({questions.length}개)
            </h2>
          </div>

          {questions.length === 0 ? (
            <Card className="text-center py-10">
              <Sparkles className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">아직 문제가 없습니다.</p>
              <p className="text-slate-400 text-xs mt-1">자료를 업로드하고 AI로 문제를 생성해 보세요.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {questions.map((q, idx) => (
                <Card key={q.id} padding="sm">
                  {editingId === q.id ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-slate-600">문제</label>
                        <textarea
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                          rows={3}
                          value={editForm.prompt || ""}
                          onChange={(e) => setEditForm((f) => ({ ...f, prompt: e.target.value }))}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(editForm.options || []).map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <button
                              onClick={() => setEditForm((f) => ({ ...f, correctIndex: oi }))}
                              className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold transition-colors ${
                                editForm.correctIndex === oi
                                  ? "bg-brand-600 text-white"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {OPTION_LABELS[oi]}
                            </button>
                            <input
                              className="flex-1 rounded border border-slate-200 px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...(editForm.options || [])];
                                newOpts[oi] = e.target.value;
                                setEditForm((f) => ({ ...f, options: newOpts }));
                              }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-slate-600">해설 (선택)</label>
                        <input
                          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                          value={editForm.explanation || ""}
                          onChange={(e) => setEditForm((f) => ({ ...f, explanation: e.target.value }))}
                          placeholder="정답 해설을 입력하세요"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                          <X className="h-3.5 w-3.5" /> 취소
                        </Button>
                        <Button size="sm" onClick={() => saveEdit(q.id)}>
                          <Check className="h-3.5 w-3.5" /> 저장
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 mb-2">{q.prompt}</p>
                        <ul className="space-y-1">
                          {q.options.map((opt, oi) => (
                            <li
                              key={oi}
                              className={`flex items-center gap-2 text-sm rounded-lg px-2.5 py-1.5 ${
                                oi === q.correctIndex
                                  ? "bg-green-50 text-green-800 font-medium"
                                  : "text-slate-600"
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                                  oi === q.correctIndex
                                    ? "bg-green-500 text-white"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {OPTION_LABELS[oi]}
                              </span>
                              {opt}
                              {oi === q.correctIndex && <CheckCircle className="h-3.5 w-3.5 text-green-500 ml-auto" />}
                            </li>
                          ))}
                        </ul>
                        {q.explanation && (
                          <p className="text-xs text-slate-500 mt-2 pl-1 border-l-2 border-slate-200">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <button
                          onClick={() => startEdit(q)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          aria-label="수정"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          aria-label="삭제"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
