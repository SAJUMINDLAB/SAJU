"use client";

/**
 * 사주 분석 결과 표시 컴포넌트
 *
 * 사주 원국(4기둥 8글자)을 시각적으로 보여주고,
 * 오행별 색상 코딩, 성격 분석, 관계 조언을 카드 형태로 표시합니다.
 */

import React, { useState } from "react";
import {
  TreePine,
  Flame,
  Mountain,
  Gem,
  Droplets,
  Sparkles,
  Heart,
  TrendingUp,
  RotateCcw,
  Loader2,
  Download,
  Star,
  Stars,
  Info
} from "lucide-react";
import type { SajuResult, Pillar, FiveElement, SajuAIReport } from "@/types/saju";
import { ELEMENT_COLORS, ELEMENT_KOREAN, STEM_ELEMENT_MAP, HEAVENLY_STEMS, HEAVENLY_STEMS_KR, EARTHLY_BRANCHES, EARTHLY_BRANCHES_KR } from "@/lib/saju/constants";
import { saveAsImage } from "@/lib/imageDownloader";
import { getShortSummaryData } from "@/lib/saju/analysis";
import ElementRadarChart from "./ElementRadarChart";
import MarkdownRenderer from "./MarkdownRenderer";

// 오행 텍스트 하이라이트 헬퍼 함수
const highlightElements = (text: string, themeColor: string = "bg-violet-500/30") => {
  if (!text) return null;

  let processedText = text;
  // 1. 장점/핵심 내용인 첫 번째 문장을 찾아서 형광펜(**) 처리
  const firstSentenceMatch = text.match(/^.*?[.?!](?=\s|$)/);
  if (firstSentenceMatch) {
    const firstSentence = firstSentenceMatch[0];
    const rest = text.substring(firstSentence.length);
    processedText = `**${firstSentence}**${rest}`;
  }

  // 2. 오행 및 ** 텍스트 분리 및 렌더링
  const regex = /(\*\*.*?\*\*|목\(木\)|화\(火\)|토\(土\)|금\(金\)|수\(水\)|'목'|'화'|'토'|'금'|'수')/g;
  const parts = processedText.split(regex);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return <span key={index} className={`font-bold text-white ${themeColor} px-1.5 py-0.5 rounded mx-0.5 leading-relaxed`}>{inner}</span>;
    }
    if (part === "목(木)" || part === "'목'") return <span key={index} className="font-bold text-emerald-400">{part}</span>;
    if (part === "화(火)" || part === "'화'") return <span key={index} className="font-bold text-red-400">{part}</span>;
    if (part === "토(土)" || part === "'토'") return <span key={index} className="font-bold text-amber-400">{part}</span>;
    if (part === "금(金)" || part === "'금'") return <span key={index} className="font-bold text-slate-300">{part}</span>;
    if (part === "수(水)" || part === "'수'") return <span key={index} className="font-bold text-blue-400">{part}</span>;
    return part;
  });
};

interface SajuResultProps {
  result: SajuResult;
  aiReport: SajuAIReport | null;
  isAiAnalyzing: boolean;
  userName: string;
  userInput: import("@/types/saju").SajuInput | null;
  onReset: () => void;
  hideAiForm?: boolean;
}

// ── 오행 아이콘 매핑 ──
const ELEMENT_ICONS: Record<FiveElement, React.ReactNode> = {
  wood: <TreePine size={16} />,
  fire: <Flame size={16} />,
  earth: <Mountain size={16} />,
  metal: <Gem size={16} />,
  water: <Droplets size={16} />,
};

export default function SajuResult({ result, aiReport, isAiAnalyzing, userName, userInput, onReset, hideAiForm = false }: SajuResultProps) {
  const { chart, dayMaster, dayMasterElement, dayPillarLabel, dominantElement, elementBalance, personalityAnalysis, relationshipAnalysis, overallAdvice } = result;

  // ── 한자 -> 한글 변환 헬퍼 ──
  const getHangulPillar = (stem: string, branch: string) => {
    const stemIdx = HEAVENLY_STEMS.indexOf(stem as any);
    const branchIdx = EARTHLY_BRANCHES.indexOf(branch as any);
    const stemKr = stemIdx >= 0 ? HEAVENLY_STEMS_KR[stemIdx] : '';
    const branchKr = branchIdx >= 0 ? EARTHLY_BRANCHES_KR[branchIdx] : '';
    return `${stemKr}${branchKr}`;
  };

  const [showAiForm, setShowAiForm] = useState(false);
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [concern, setConcern] = useState("");
  const [stressRelief, setStressRelief] = useState("");
  const [energyLevel, setEnergyLevel] = useState("");
  const [mbti, setMbti] = useState("");
  const [isImageLoading, setIsImageLoading] = useState(false);

  const handleDownloadImage = async () => {
    setIsImageLoading(true);
    try {
      await saveAsImage('pdf-content', '기본사주분석_' + userName);
    } catch (error) {
      console.error('이미지 다운로드 실패:', error);
      alert('이미지 생성 중 오류가 발생했습니다.');
    } finally {
      setIsImageLoading(false);
    }
  };

  // ── 토스 결제 연동 ──
  const handlePayment = async () => {
    if (!concern || !stressRelief || !energyLevel || !mbti) return;
    setIsPaymentLoading(true);

    try {
      // 1. 결제 전 데이터를 sessionStorage에 저장 (리다이렉트 후 복원용)
      sessionStorage.setItem("saju_result", JSON.stringify(result));
      sessionStorage.setItem("saju_userInput", JSON.stringify(userInput));
      sessionStorage.setItem("saju_userName", userName);
      sessionStorage.setItem("saju_deepQuestions", JSON.stringify({ concern, stressRelief, energyLevel, mbti }));

      // 2. 토스페이먼트 SDK 로드
      const { loadTossPayments } = await import("@tosspayments/tosspayments-sdk");
      const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
      if (!clientKey) throw new Error("결제 시스템 설정 오류: Client Key가 없습니다.");

      const tossPayments = await loadTossPayments(clientKey);
      const payment = tossPayments.payment({ customerKey: `GUEST_${Date.now()}` });

      // 3. 주문번호 생성
      const { generateOrderId } = await import("@/types/payment");
      const orderId = generateOrderId();

      // 4. 결제창 오픈
      await payment.requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: 14900 },
        orderId,
        orderName: "심층 사주 심리 분석 리포트",
        successUrl: `${window.location.origin}/payment/success`,
        failUrl: `${window.location.origin}/payment/fail`,
      });
    } catch (error) {
      console.error("[결제 오류]", error);
      setIsPaymentLoading(false);
    }
  };

  // ── 테스트 모드 (결제 건너뛰기) ──
  const handleMockPayment = () => {
    if (!concern || !stressRelief || !energyLevel || !mbti) return;
    
    sessionStorage.setItem("saju_result", JSON.stringify(result));
    sessionStorage.setItem("saju_userInput", JSON.stringify(userInput));
    sessionStorage.setItem("saju_userName", userName);
    sessionStorage.setItem("saju_deepQuestions", JSON.stringify({ concern, stressRelief, energyLevel, mbti }));

    // 가짜 파라미터로 성공 페이지 즉시 이동
    window.location.href = `/payment/success?orderId=test_mock_order&paymentKey=test_mock_key&amount=14900`;
  };

  const pillars: { label: string; pillar: Pillar | null }[] = [
    { label: "시주(時)", pillar: chart.timePillar },
    { label: "일주(日)", pillar: chart.dayPillar },
    { label: "월주(月)", pillar: chart.monthPillar },
    { label: "년주(年)", pillar: chart.yearPillar },
  ];

  return (
    <div id="pdf-content" className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 bg-[#0b0d17] p-2 sm:p-6 pb-4">
      {/* ── 오행 에너지 분포 시각화 ── */}
      <div className="text-center space-y-3 mb-6">
        <h2 className="text-xl font-bold text-white">
          <span className="text-violet-400">{userName}</span>님의 사주 원국
        </h2>
        
        {/* 60갑자 일주 배지 */}
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${ELEMENT_COLORS[dayMasterElement].bg} border ${ELEMENT_COLORS[dayMasterElement].border}`}>
          <span className={`text-base font-bold ${ELEMENT_COLORS[dayMasterElement].text}`}>
            {dayPillarLabel}
          </span>
        </div>
      </div>

      {/* ── ✨ 요약보기 (3단 카드) ── */}
      {result.favorableElement && result.currentDaewun && (() => {
        const summary = getShortSummaryData(
          `${chart.dayPillar.heavenlyStem}${chart.dayPillar.earthlyBranch}`,
          dayMaster,
          dayMasterElement,
          chart.monthPillar?.earthlyBranch || "子",
          result.favorableElement,
          `${result.currentDaewun.pillar.heavenlyStem}${result.currentDaewun.pillar.earthlyBranch}`,
          result.currentDaewun.ageStart
        );
        return (
          <div className="space-y-6 animate-fade-in-up">
            <div className="glass-card p-6 sm:p-8 relative overflow-hidden border-amber-500/30 bg-gradient-to-br from-amber-500/5 via-violet-500/5 to-transparent">
              {/* 장식용 빛 효과 */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>
              
              <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
                <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300">
                  <Stars size={20} />
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">
                  핵심 요약
                </h3>
              </div>
              
              <div className="space-y-5 text-slate-200 leading-loose text-base sm:text-lg relative z-10">
                <p className="font-medium">
                  {summary.season}에 태어난 <strong className={`px-2 py-0.5 rounded bg-white/10 text-xl mx-1 ${ELEMENT_COLORS[dayMasterElement].text}`}>{summary.dayPillar}({getHangulPillar(dayMaster, chart.dayPillar.earthlyBranch)})</strong> — 당신은 <span className="text-amber-300 font-bold">'{summary.dayPillarKeyword}'</span> 기운을 타고났습니다.
                  <br className="hidden sm:block"/>
                  <span className="text-slate-300 text-sm sm:text-base mt-2 block border-l-2 border-violet-500/50 pl-3">{summary.dayMasterDescription}</span>
                </p>
                <p>
                  사주의 전반적인 균형을 바로잡고 삶에 강력한 긍정적 에너지를 불어넣어 주는 핵심 열쇠인 <strong className="text-white">용신(用神)</strong>은 바로 <span className={`font-extrabold text-xl mx-1 bg-white/10 px-2 py-0.5 rounded ${ELEMENT_COLORS[summary.favorableElement].text}`}>'{summary.favorableKr}({summary.favorableHanja})'</span> 기운입니다.
                  <br className="hidden sm:block"/>
                  <span className="text-slate-300 text-sm sm:text-base mt-2 block border-l-2 border-amber-500/50 pl-3">{summary.yongshinSummary} 이 기운을 일상에서 적극적으로 활용하면 막혀있던 흐름이 트이고 뜻밖의 귀인을 만나는 등 삶의 질이 한층 더 높아질 수 있습니다.</span>
                </p>
                <p>
                  또한, 당신은 현재 {summary.ageStart}세부터 시작된 <strong className={`font-extrabold text-xl mx-1 bg-white/10 px-2 py-0.5 rounded ${ELEMENT_COLORS[STEM_ELEMENT_MAP[summary.daewunPillar[0]]].text}`}>{summary.daewunPillar}({getHangulPillar(result.currentDaewun.pillar.heavenlyStem, result.currentDaewun.pillar.earthlyBranch)})</strong> 대운의 거대한 흐름 속에 놓여 있습니다.
                  <br className="hidden sm:block"/>
                  <span className="text-slate-300 text-sm sm:text-base mt-2 block border-l-2 border-blue-500/50 pl-3">대운이란 10년마다 바뀌는 내 인생의 계절이자 무대 배경과도 같습니다. 이 10년의 주기가 선사하는 새로운 기회와 환경의 변화를 잘 이해하고, 용신의 기운과 맞물려 활용한다면 한 단계 더 높이 도약하는 뜻깊고 찬란한 시기가 될 것입니다.</span>
                </p>
              </div>
            </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {/* 나의 일간 */}
          <div className="glass-card flex flex-col items-center justify-center p-6 border-violet-500/20 hover:border-violet-500/40 transition-colors group">
            <div className="w-10 h-10 rounded-full bg-violet-500/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <span className="text-violet-300 font-bold text-xs">본질</span>
            </div>
            <p className="text-xs text-slate-400 mb-1">나의 일간</p>
            <p className={`text-4xl font-black mb-1 drop-shadow-md ${ELEMENT_COLORS[dayMasterElement].text}`}>
              {dayMaster}{chart.dayPillar.earthlyBranch}
            </p>
            <p className={`text-sm font-bold bg-white/5 px-3 py-1 rounded-full mt-2 ${ELEMENT_COLORS[dayMasterElement].text}`}>
              {ELEMENT_KOREAN[dayMasterElement]}
            </p>
          </div>

          {/* 행운 에너지 (용신) */}
          <div className="glass-card flex flex-col items-center justify-center p-6 border-amber-500/20 hover:border-amber-500/40 transition-colors group relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 opacity-10">
              <Sparkles size={40} className="text-amber-400" />
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <span className="text-amber-300 font-bold text-xs">열쇠</span>
            </div>
            <p className="text-xs text-slate-400 mb-1">이로운 오행 (용신)</p>
            <p className={`text-4xl font-black mb-1 drop-shadow-md ${ELEMENT_COLORS[result.favorableElement].text}`}>
              {result.favorableElement === 'wood' ? '木' : result.favorableElement === 'fire' ? '火' : result.favorableElement === 'earth' ? '土' : result.favorableElement === 'metal' ? '金' : '水'}
            </p>
            <p className={`text-sm font-bold bg-white/5 px-3 py-1 rounded-full mt-2 ${ELEMENT_COLORS[result.favorableElement].text}`}>
              {ELEMENT_KOREAN[result.favorableElement]}
            </p>
          </div>

          {/* 현재 10년 테마 (대운) */}
          <div className="glass-card flex flex-col items-center justify-center p-6 border-blue-500/20 hover:border-blue-500/40 transition-colors group">
            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <span className="text-blue-300 font-bold text-xs">흐름</span>
            </div>
            <p className="text-xs text-slate-400 mb-1">현재 대운</p>
            <p className="text-4xl font-black mb-1 text-white drop-shadow-md">
              {result.currentDaewun.pillar.heavenlyStem}{result.currentDaewun.pillar.earthlyBranch}
            </p>
            <p className="text-sm font-bold text-blue-300 bg-white/5 px-3 py-1 rounded-full mt-2">
              {result.currentDaewun.ageStart}~{result.currentDaewun.ageEnd}세
            </p>
          </div>
        </div>
      </div>
      )})()}

      {/* ── 사주 4기둥 카드 ── */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 pdf-keep-together">
        {pillars.map(({ label, pillar }, index) => (
          <div
            key={label}
            className="pillar-card animate-fade-in-up"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            {/* 기둥 라벨 */}
            <p className="text-[10px] sm:text-xs text-white/40 mb-2 font-medium">{label}</p>

            {pillar ? (
              <>
                {/* 천간 */}
                <div
                  className={`rounded-lg p-2 sm:p-3 mb-1.5 ${ELEMENT_COLORS[pillar.stemElement].bg} border ${ELEMENT_COLORS[pillar.stemElement].border}`}
                >
                  <p className={`text-xl sm:text-2xl font-bold ${ELEMENT_COLORS[pillar.stemElement].text}`}>
                    {pillar.heavenlyStem}
                  </p>
                  <p className="text-[10px] text-white/40 mt-0.5">
                    {pillar.heavenlyStemKorean}
                  </p>
                </div>

                {/* 지지 */}
                <div
                  className={`rounded-lg p-2 sm:p-3 ${ELEMENT_COLORS[pillar.branchElement].bg} border ${ELEMENT_COLORS[pillar.branchElement].border}`}
                >
                  <p className={`text-xl sm:text-2xl font-bold ${ELEMENT_COLORS[pillar.branchElement].text}`}>
                    {pillar.earthlyBranch}
                  </p>
                  <p className="text-[10px] text-white/40 mt-0.5">
                    {pillar.earthlyBranchKorean}
                  </p>
                </div>
              </>
            ) : (
              /* 시간 모름 */
              <div className="rounded-lg p-2 sm:p-3 bg-white/5 border border-white/10 h-full flex items-center justify-center">
                <p className="text-sm text-white/30">모름</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ── 오행 분포 바 ── */}
      <div className="glass-card p-4 space-y-3 pdf-keep-together">
        <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
          <TrendingUp size={16} className="text-violet-400" />
          오행 분포
        </h3>
        <div className="space-y-2">
          {(Object.entries(elementBalance) as [FiveElement, number][]).map(
            ([element, count]) => {
              const total = Object.values(elementBalance).reduce((a, b) => a + b, 0);
              const percentage = total > 0 ? (count / total) * 100 : 0;
              return (
                <div key={element} className="flex items-center gap-2">
                  <span className={`flex items-center gap-1 w-20 text-xs ${ELEMENT_COLORS[element].text}`}>
                    {ELEMENT_ICONS[element]}
                    {ELEMENT_KOREAN[element]}
                  </span>
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${ELEMENT_COLORS[element].gradient} transition-all duration-1000 ease-out`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-xs text-white/40 w-6 text-right">{count}</span>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* ── 성격 분석 ── */}
      <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up border-amber-500/20 shadow-[0_4px_20px_rgba(245,158,11,0.05)] pdf-keep-together" style={{ animationDelay: "0.3s" }}>
        <h3 className="text-lg sm:text-xl font-bold text-amber-300 flex items-center gap-2 border-b border-amber-500/20 pb-3">
          <Sparkles size={22} className="text-amber-400" />
          기본 성격 분석
        </h3>
        <p className="text-base sm:text-lg text-slate-200 leading-loose whitespace-pre-line font-medium">
          {highlightElements(personalityAnalysis, "bg-amber-500/30")}
        </p>
      </div>

      {/* ── 관계 분석 ── */}
      <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up border-pink-500/20 shadow-[0_4px_20px_rgba(236,72,153,0.05)] pdf-keep-together" style={{ animationDelay: "0.4s" }}>
        <h3 className="text-lg sm:text-xl font-bold text-pink-300 flex items-center gap-2 border-b border-pink-500/20 pb-3">
          <Heart size={22} className="text-pink-400" />
          관계 & 연애 조언
        </h3>
        <p className="text-base sm:text-lg text-slate-200 leading-loose whitespace-pre-line font-medium">
          {highlightElements(relationshipAnalysis, "bg-pink-500/30")}
        </p>
      </div>

      {/* ── 오행 균형 조언 ── */}
      <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up border-emerald-500/20 shadow-[0_4px_20px_rgba(16,185,129,0.05)] pdf-keep-together" style={{ animationDelay: "0.5s" }}>
        <h3 className="text-lg sm:text-xl font-bold text-emerald-300 flex items-center gap-2 border-b border-emerald-500/20 pb-3">
          <TrendingUp size={22} className="text-emerald-400" />
          오행 균형 분석
        </h3>
        <p className="text-base sm:text-lg text-slate-200 leading-loose whitespace-pre-line font-medium">
          {highlightElements(overallAdvice, "bg-emerald-500/30")}
        </p>
      </div>

      {/* ── AI 심층 심리 분석 리포트 (유료) ── */}
      {!hideAiForm && (
        isAiAnalyzing ? (
          <div className="glass-card p-10 flex flex-col items-center justify-center space-y-4 border-violet-500/30 bg-violet-500/5">
            <Loader2 size={36} className="text-violet-400 animate-spin" />
            <div className="text-center space-y-1">
              <h3 className="text-white/90 font-medium">심층 심리 분석 중...</h3>
              <p className="text-xs text-white/50">방대한 명리학 데이터와 심리학 기제를 바탕으로<br/>리포트를 작성하고 있습니다. (약 30~60초 소요)</p>
            </div>
          </div>
        ) : aiReport ? (
          <div className="space-y-6 pt-2">
            <div className="glass-card p-6 sm:p-8 border-violet-500/20 shadow-[0_0_15px_rgba(139,92,246,0.1)] mb-8">
              <h3 className="text-xl font-bold text-center text-violet-300 mb-6 border-b border-violet-500/30 pb-4">
                <Star className="inline-block mr-2 w-5 h-5 text-amber-400" />
                오행 에너지 밸런스 <span className="text-[10px] text-white/20">({dayMasterElement})</span>
              </h3>
              <ElementRadarChart balance={result.elementBalance} dayMasterElement={dayMasterElement} favorableElement={result.favorableElement} />
            </div>

            <div className="glass-card p-6 sm:p-8 space-y-3 animate-fade-in-up pdf-keep-together" style={{ animationDelay: "0.2s" }}>
              <h3 className="text-lg font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <Sparkles size={20} className="text-amber-400" />
                1. 핵심 기질
              </h3>
              <MarkdownRenderer content={aiReport.core_trait || ''} />
            </div>
            
            <div className="glass-card p-6 sm:p-8 space-y-3 animate-fade-in-up pdf-keep-together" style={{ animationDelay: "0.3s" }}>
              <h3 className="text-lg font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <Sparkles size={20} className="text-blue-400" />
                2. 직업 및 진로적성
              </h3>
              <MarkdownRenderer content={aiReport.career_aptitude || ''} />
            </div>
            
            <div className="glass-card p-6 sm:p-8 space-y-3 animate-fade-in-up pdf-keep-together" style={{ animationDelay: "0.4s" }}>
              <h3 className="text-lg font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <Heart size={20} className="text-pink-400" />
                3. 연애 및 애착유형
              </h3>
              <MarkdownRenderer content={aiReport.relationship_attachment || ''} />
            </div>
            
            <div className="glass-card p-6 sm:p-8 space-y-3 animate-fade-in-up pdf-keep-together" style={{ animationDelay: "0.5s" }}>
              <h3 className="text-lg font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <TrendingUp size={20} className="text-emerald-400" />
                4. 스트레스와 무의식적 방어기제
              </h3>
              <MarkdownRenderer content={aiReport.stress_defense || ''} />
            </div>
            
            <div className="glass-card p-6 sm:p-8 space-y-3 animate-fade-in-up pdf-keep-together" style={{ animationDelay: "0.6s" }}>
              <h3 className="text-lg font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                <TrendingUp size={20} className="text-indigo-400" />
                5. 시기별 에너지 흐름
              </h3>
              <MarkdownRenderer content={aiReport.energy_flow || ''} />
            </div>
            
            <div className="glass-card p-6 sm:p-8 space-y-3 animate-fade-in-up bg-violet-900/20 border-violet-500/40 shadow-[0_0_20px_rgba(139,92,246,0.15)] pdf-keep-together" style={{ animationDelay: "0.7s" }}>
              <h3 className="text-lg font-bold text-violet-300 flex items-center gap-2 border-b border-violet-500/30 pb-3 mb-4">
                <Gem size={20} className="text-violet-400" />
                6. 성장을 위한 처방전 (솔루션)
              </h3>
              <MarkdownRenderer content={aiReport.solution || ''} />
            </div>
          </div>
        ) : showAiForm ? (
        <div className="glass-card p-6 space-y-6 border-violet-500/30">
          <div className="text-center space-y-2 mb-4">
            <h3 className="text-lg font-bold text-violet-400">심층 사주 분석</h3>
            <p className="text-xs text-white/60">더 깊은 통찰을 위해 아래 질문에 답변해 주세요.</p>
          </div>
          
          {/* 고민 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/70">1. 현재 직면한 가장 큰 고민</label>
            <select className="input-field" value={concern} onChange={(e) => setConcern(e.target.value)}>
              <option value="">선택해 주세요</option>
              <option value="선택 안 함">선택 안 함</option>
              <option value="진로 및 방향성">진로 및 방향성</option>
              <option value="대인관계 속 일어나는 갈등">대인관계 속 일어나는 갈등</option>
              <option value="금전 및 재정 문제">금전 및 재정 문제</option>
              <option value="심리적 안정과 자아 탐구">심리적 안정과 자아 탐구</option>
            </select>
          </div>

          {/* 스트레스 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/70">2. 평소 스트레스 대처 방안</label>
            <select className="input-field" value={stressRelief} onChange={(e) => setStressRelief(e.target.value)}>
              <option value="">선택해 주세요</option>
              <option value="선택 안 함">선택 안 함</option>
              <option value="혼자만의 시간 가지며 정리하기">혼자만의 시간 가지며 정리하기</option>
              <option value="주변 사람들과 대화하며 풀기">주변 사람들과 대화하며 풀기</option>
              <option value="운동이나 취미 등 활동에 몰입하기">운동이나 취미 등 활동에 몰입하기</option>
              <option value="일단 수면과 충분한 휴식 취하기">일단 수면과 충분한 휴식 취하기</option>
            </select>
          </div>

          {/* 에너지 상태 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/70">3. 최근의 심리적 에너지 상태</label>
            <select className="input-field" value={energyLevel} onChange={(e) => setEnergyLevel(e.target.value)}>
              <option value="">선택해 주세요</option>
              <option value="선택 안 함">선택 안 함</option>
              <option value="모든 것이 지치고 무기력함">모든 것이 지치고 무기력함</option>
              <option value="생각과 걱정이 많아 불안함">생각과 걱정이 많아 불안함</option>
              <option value="대체로 평온하고 안정적임">대체로 평온하고 안정적임</option>
              <option value="새로운 도전을 향한 의지가 넘침">새로운 도전을 향한 의지가 넘침</option>
            </select>
          </div>

          {/* MBTI 선택 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-white/70">4. 본인의 MBTI 성격 유형</label>
            <select className="input-field" value={mbti} onChange={(e) => setMbti(e.target.value)}>
              <option value="">선택해 주세요</option>
              <option value="선택 안 함">선택 안 함 (모름)</option>
              <option value="INTJ">INTJ - 용의주도한 전략가</option>
              <option value="INTP">INTP - 논리적인 사색가</option>
              <option value="ENTJ">ENTJ - 대담한 통솔자</option>
              <option value="ENTP">ENTP - 뜨거운 논쟁을 즐기는 변론가</option>
              <option value="INFJ">INFJ - 선의의 옹호자</option>
              <option value="INFP">INFP - 열정적인 중재자</option>
              <option value="ENFJ">ENFJ - 정의로운 사회운동가</option>
              <option value="ENFP">ENFP - 재기발랄한 활동가</option>
              <option value="ISTJ">ISTJ - 청렴결백한 논리주의자</option>
              <option value="ISFJ">ISFJ - 용감한 수호자</option>
              <option value="ESTJ">ESTJ - 엄격한 관리자</option>
              <option value="ESFJ">ESFJ - 사교적인 외교관</option>
              <option value="ISTP">ISTP - 만능 재주꾼</option>
              <option value="ISFP">ISFP - 호기심 많은 예술가</option>
              <option value="ESTP">ESTP - 모험을 즐기는 사업가</option>
              <option value="ESFP">ESFP - 자유로운 영혼의 연예인</option>
            </select>
          </div>

          <div className="pt-4 mt-2">
            <div className="text-center space-y-2 mb-4">
              <h3 className="text-lg font-bold text-violet-400">✨ 프리미엄 심층 리포트 안내</h3>
              <p className="text-sm text-slate-300">
                결제 완료 시 <strong className="text-amber-400 font-bold bg-amber-400/10 px-1 rounded">A4용지 20장 이상 분량</strong>의 심층 리포트가 즉시 발행됩니다.
              </p>
            </div>

            {/* 제공 내역 프리뷰 카드 */}
            <div className="bg-gradient-to-br from-violet-500/10 to-transparent border border-violet-500/20 rounded-xl p-5 mb-4 text-sm text-slate-300 space-y-3 shadow-inner">
              <p className="font-bold text-white mb-3 text-base flex items-center gap-2">
                <Gem size={18} className="text-violet-400" /> 제공되는 분석 내용
              </p>
              <ul className="space-y-2.5">
                <li className="flex items-start gap-2">
                  <span className="text-violet-400 mt-0.5 shrink-0">🔹</span> 
                  <span><strong className="text-white font-medium">1. 심층 기질 분석:</strong> 나의 진짜 무의식과 타고난 본성</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-400 mt-0.5 shrink-0">🔹</span> 
                  <span><strong className="text-white font-medium">2. 진로 및 적성:</strong> 나에게 유리한 사회적 페르소나와 직업군</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-400 mt-0.5 shrink-0">🔹</span> 
                  <span><strong className="text-white font-medium">3. 관계 및 애착 심리:</strong> 연애 패턴과 대인관계 갈등 해결법</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-400 mt-0.5 shrink-0">🔹</span> 
                  <span><strong className="text-white font-medium">4. 스트레스 방어기제:</strong> 내면의 취약점 진단 및 무의식 정화법</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-400 mt-0.5 shrink-0">🔹</span> 
                  <span><strong className="text-white font-medium">5. 시기별 운의 흐름:</strong> 10년 단위 대운 분석과 현재 심리적 계절</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 mt-0.5 shrink-0">🔹</span> 
                  <span><strong className="text-amber-300 font-medium">6. 맞춤형 솔루션:</strong> 현재 직면한 고민을 타파할 운명론적 처방전</span>
                </li>
              </ul>
            </div>
          </div>

          <button
            type="button"
            className="w-full btn-primary py-4 text-base mt-2"
            disabled={!concern || !stressRelief || !energyLevel || !mbti || isPaymentLoading}
            onClick={handlePayment}
          >
            {isPaymentLoading ? (
              <><Loader2 size={16} className="animate-spin" /> 결제 준비 중...</>
            ) : (
              <>💳 14,900원 결제하고 심층 분석 받기</>
            )}
          </button>

          {/* 테스트용 바이패스 버튼 */}
          <button
            type="button"
            className="w-full bg-white/5 hover:bg-white/10 text-white/60 py-2 rounded-lg text-sm transition-colors border border-white/10"
            disabled={!concern || !stressRelief || !energyLevel || !mbti}
            onClick={handleMockPayment}
          >
            🛠️ [테스트용] 결제 없이 바로 분석 결과 보기
          </button>
        </div>
      ) : (
         <div className="no-print flex gap-2 pt-2 pb-4">
           <button
             type="button"
             onClick={() => setShowAiForm(true)}
             className="w-full glass-card p-4 text-violet-400 font-semibold hover:bg-white/5 transition-colors border-violet-500/30"
           >
             ✨ 심층 사주 분석하기
           </button>
         </div>
        )
      )}

      {/* ── 안내 문구 ── */}
      {!hideAiForm && (
        <div className="no-print text-center space-y-4 pt-4">
          <p className="text-xs text-white/30">
            ※ 이 분석은 전통 명리학과 심리학 기제를 바탕으로 생성된 결과입니다.
          </p>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 transition-colors"
          >
            <RotateCcw size={14} />
            다시 분석하기
          </button>
        </div>
      )}
    </div>
  );
}
