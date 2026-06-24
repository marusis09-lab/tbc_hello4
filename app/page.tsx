"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Sparkles } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

export default function HomePage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<{ code?: string; name?: string }>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const newErrors: typeof errors = {};
    if (!code.trim()) newErrors.code = "참여 코드를 입력해 주세요.";
    if (!name.trim()) newErrors.name = "이름을 입력해 주세요.";
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/quizzes/by-code?code=${encodeURIComponent(code.trim().toUpperCase())}`);
      if (!res.ok) {
        setErrors({ code: "유효하지 않은 참여 코드입니다." });
        return;
      }
      const data = await res.json();
      sessionStorage.setItem("studentName", name.trim());
      router.push(`/quiz/${data.code}?name=${encodeURIComponent(name.trim())}`);
    } catch {
      setErrors({ code: "오류가 발생했습니다. 다시 시도해 주세요." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-600 rounded-2xl mb-4 shadow-lg shadow-brand-200">
            <BookOpen className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">AI 퀴즈</h1>
          <p className="text-slate-500">참여 코드와 이름을 입력해 퀴즈를 시작하세요.</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            <Input
              label="참여 코드"
              placeholder="예: AB12CD"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setErrors((prev) => ({ ...prev, code: undefined }));
              }}
              error={errors.code}
              required
              autoComplete="off"
              className="tracking-widest text-center font-mono text-lg uppercase"
              maxLength={8}
            />
            <Input
              label="이름"
              placeholder="홍길동"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              required
              autoComplete="name"
            />
            <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
              <Sparkles className="h-4 w-4" />
              퀴즈 시작하기
            </Button>
          </form>
        </div>

        {/* Admin link */}
        <p className="text-center mt-6 text-sm text-slate-400">
          교육담당자이신가요?{" "}
          <a href="/admin" className="text-brand-600 hover:text-brand-700 font-medium underline-offset-2 hover:underline">
            관리자 페이지로 이동
          </a>
        </p>
      </div>
    </div>
  );
}
