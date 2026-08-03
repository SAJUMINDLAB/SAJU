"use client";

/**
 * 메인 페이지
 *
 * 사주 입력 폼 → API 호출 → 결과 표시의 전체 플로우를 오케스트레이션합니다.
 * 상태 관리: 입력(form) → 로딩(loading) → 결과(result) → 다시 분석(form)
 */

import React, { useState, useCallback } from "react";
import { Moon, Stars, AlertCircle, Sparkles } from "lucide-react";
import SajuForm from "@/components/SajuForm";
import SajuResultView from "@/components/SajuResult";
import type { SajuInput, SajuResult, SajuApiResult } from "@/types/saju";

export default function HomePage() {
  // ── 1단계: 기본 사주 분석 상태 ──
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SajuResult | null>(null);
  const [userName, setUserName] = useState("");
  const [userInput, setUserInput] = useState<SajuInput | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // ── API 호출 → 결과 저장 ──
  const handleSubmit = useCallback(async (data: SajuInput) => {
    setIsLoading(true);
    setApiError(null);

    try {
      const response = await fetch("/api/saju", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json: SajuApiResult = await response.json();

      if (!json.success) {
        setApiError(json.error);
        return;
      }

      setUserName(data.name);
      setUserInput(data);
      setResult(json.data);
    } catch {
      setApiError("서버와 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ── 다시 분석하기 ──
  const handleReset = useCallback(() => {
    setResult(null);
    setUserInput(null);
    setUserName("");
    setApiError(null);
  }, []);

  return (
    <main className="flex-1 flex flex-col items-center justify-start px-4 py-8 sm:py-12">
      {/* ── 상단 타이틀 영역 ── */}
      <header className="text-center mb-8 sm:mb-10 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/20 border border-violet-500/30 mb-5 animate-fade-in-up">
          <Sparkles size={14} className="text-violet-300" />
          <span className="text-xs font-semibold text-violet-200 tracking-wider">무료 기본 사주 분석</span>
        </div>
        <div className="flex items-center justify-center gap-2 mb-3">
          <Moon size={32} className="text-violet-400 animate-float" />
          <Stars size={24} className="text-amber-400/80" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
          SAJUMINDLAB <span className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-amber-300 block mt-2 sm:inline sm:mt-0 sm:ml-2">- 사주심리연구소</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-sm mx-auto leading-relaxed">
          생년월일시를 입력하면<br/>당신만의 사주 원국을 분석해 드립니다.
        </p>
      </header>

      {/* ── 메인 카드 ── */}
      <div className="w-full max-w-2xl">
        <div className="glass-card p-6 sm:p-8 pulse-glow">
          {/* API 에러 표시 */}
          {apiError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 mb-6 animate-fade-in-up">
              <AlertCircle size={16} className="text-red-400 mt-0.5 shrink-0" />
              <p className="text-sm text-red-400">{apiError}</p>
            </div>
          )}

          {/* 결과 화면 또는 입력 폼 */}
          {result ? (
            <SajuResultView
              result={result}
              aiReport={null}
              isAiAnalyzing={false}
              userName={userName}
              userInput={userInput}
              onReset={handleReset}
            />
          ) : (
            <SajuForm onSubmit={handleSubmit} isLoading={isLoading} />
          )}
        </div>

        {/* ── 하단 안내 ── */}
        <div className="flex flex-col items-center justify-center mt-6 space-y-2">
          <img src="/logo.png" alt="SAJUMINDLAB Logo" className="w-24 sm:w-28 h-auto opacity-70" />
          <p className="text-center text-[11px] text-white/20">
            © SAJUMINDLAB 사주심리 - 사주심리분석서비스
          </p>
        </div>
      </div>
    </main>
  );
}
