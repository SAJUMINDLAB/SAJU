'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Loader2, CheckCircle, Download, Mail, AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import type { SajuResult, SajuInput, SajuAIReport } from '@/types/saju';
import SajuResultComponent from '@/components/SajuResult';
import { saveAsImage } from '@/lib/imageDownloader';
import ElementRadarChart from '@/components/ElementRadarChart';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import { Star, Sparkles, Heart, TrendingUp, Gem } from 'lucide-react';

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [status, setStatus] = useState<'confirming' | 'analyzing' | 'complete' | 'error'>('confirming');
  const [errorMsg, setErrorMsg] = useState<string>('');
  
  const [sajuResult, setSajuResult] = useState<SajuResult | null>(null);
  const [sajuInput, setSajuInput] = useState<SajuInput | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [deepQuestions, setDeepQuestions] = useState<{ concern?: string, stressRelief?: string, energyLevel?: number } | null>(null);
  const [aiReport, setAiReport] = useState<SajuAIReport | null>(null);
  
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);

  useEffect(() => {
    const paymentKey = searchParams.get('paymentKey');
    const orderId = searchParams.get('orderId');
    const amount = searchParams.get('amount');

    if (!paymentKey || !orderId || !amount) {
      setStatus('error');
      setErrorMsg('유효하지 않은 결제 정보입니다.');
      return;
    }

    // Load data from sessionStorage
    try {
      const storedResult = sessionStorage.getItem('saju_result');
      const storedInput = sessionStorage.getItem('saju_userInput');
      const storedName = sessionStorage.getItem('saju_userName');
      const storedDeepQ = sessionStorage.getItem('saju_deepQuestions');

      let parsedResult, parsedInput, parsedName, parsedDeepQ;

      if (storedResult) {
        parsedResult = JSON.parse(storedResult);
        setSajuResult(parsedResult);
      }
      if (storedInput) {
        parsedInput = JSON.parse(storedInput);
        setSajuInput(parsedInput);
      }
      if (storedName) {
        parsedName = storedName;
        setUserName(parsedName);
      }
      if (storedDeepQ) {
        parsedDeepQ = JSON.parse(storedDeepQ);
        setDeepQuestions(parsedDeepQ);
      }
    } catch (e) {
      console.error('Failed to parse session storage data', e);
    }

    const confirmAndAnalyze = async () => {
      try {
        // 0. 로컬 스토리지 데이터 로드
        const storedResult = sessionStorage.getItem('saju_result');
        const storedInput = sessionStorage.getItem('saju_userInput');
        const storedDeepQ = sessionStorage.getItem('saju_deepQuestions');
        const storedName = sessionStorage.getItem('saju_userName');

        const parsedResult = storedResult ? JSON.parse(storedResult) : null;
        const parsedInput = storedInput ? JSON.parse(storedInput) : null;
        const parsedDeepQ = storedDeepQ ? JSON.parse(storedDeepQ) : null;
        const parsedName = storedName || '고객';

        // 1. 결제 승인 (및 DB 저장/메일 발송)
        const confirmRes = await fetch('/api/payment/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            paymentKey, 
            orderId, 
            amount,
            sajuInput: parsedInput
          }),
        });

        if (!confirmRes.ok) {
          const errorData = await confirmRes.json();
          throw new Error(errorData.error || '결제 승인에 실패했습니다.');
        }

        setStatus('analyzing');

        // 2. AI 분석 실행
        const analyzeRes = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sajuResult: parsedResult,
            userInput: { ...parsedInput, ...parsedDeepQ },
          }),
        });

        if (!analyzeRes.ok) {
          throw new Error('AI 분석 중 오류가 발생했습니다.');
        }

        const reportData = await analyzeRes.json();
        setAiReport(reportData);

        // 3. 분석 결과 DB 저장
        try {
          const saveRes = await fetch('/api/save-result', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userName: parsedName,
              userInput: { ...parsedInput, ...parsedDeepQ },
              sajuResult: parsedResult,
              aiReport: reportData
            }),
          });
          if (saveRes.ok) {
            const saveData = await saveRes.json();
            setResultId(saveData.id);
          } else {
            console.warn("DB 저장 실패 (결과 화면은 정상 표시됨)");
          }
        } catch (saveErr) {
          console.error("DB 저장 중 예외 발생:", saveErr);
        }

        setStatus('complete');

      } catch (err: any) {
        setStatus('error');
        setErrorMsg(err.message || '알 수 없는 오류가 발생했습니다.');
      }
    };

    confirmAndAnalyze();
  }, [searchParams]);

  const handleDownloadImage = async () => {
    setIsImageLoading(true);
    try {
      await saveAsImage('pdf-content', `사주심리_분석리포트_${userName}`);
    } catch (error) {
      console.error('이미지 다운로드 실패:', error);
      alert('이미지 생성 중 오류가 발생했습니다.');
    } finally {
      setIsImageLoading(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    if (!resultId) {
      alert('결과 데이터가 아직 저장되지 않았습니다. 잠시 후 다시 시도해주세요.');
      return;
    }

    setIsSendingEmail(true);
    try {
      const sendRes = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          resultId,
        }),
      });

      if (sendRes.ok) {
        alert('이메일이 성공적으로 발송되었습니다.');
        setIsEmailModalOpen(false);
      } else {
        const errorData = await sendRes.json();
        throw new Error(errorData.error || '이메일 발송 실패');
      }
    } catch (error: any) {
      console.error('이메일 발송 에러:', error);
      alert(error.message || '이메일 발송 중 오류가 발생했습니다.');
    } finally {
      setIsSendingEmail(false);
    }
  };

  if (status === 'confirming') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <Loader2 className="w-12 h-12 text-violet-400 animate-spin" />
        <p className="text-lg text-slate-300">결제 확인 중...</p>
      </div>
    );
  }

  if (status === 'analyzing') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <Loader2 className="w-12 h-12 text-amber-400 animate-spin" />
        <div className="text-center space-y-2">
          <p className="text-xl font-bold text-white">심층 사주 분석중...</p>
          <p className="text-slate-400 text-sm">잠시만 기다려 주세요. 보다 정밀한 맞춤 분석을 위해 1분에서 최대 5분까지 소요될 수 있습니다.<br/><span className="text-rose-400 font-semibold">(분석 도중 창을 닫거나 새로고침하지 마세요)</span></p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <AlertCircle className="w-16 h-16 text-red-400" />
        <h2 className="text-2xl font-bold text-white">오류가 발생했습니다</h2>
        <p className="text-slate-300">{errorMsg}</p>
        <button
          onClick={() => router.push('/')}
          className="btn-primary mt-4 flex items-center justify-center gap-2 w-full max-w-xs"
        >
          <ArrowLeft className="w-5 h-5" />
          처음으로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="text-center space-y-4 mb-10">
        <div className="inline-flex items-center justify-center p-3 bg-violet-500/20 rounded-full mb-4">
          <CheckCircle className="w-10 h-10 text-violet-400" />
        </div>
        <h1 className="text-3xl font-bold text-white">분석이 완료되었습니다!</h1>
        <p className="text-slate-300">{userName}님의 심층 심리 분석 리포트입니다.</p>
      </div>

      <div id="pdf-content" className="bg-[#0b0d17] p-2 sm:p-6 pb-12">
        {sajuResult && (
          <div className="mb-12">
            <SajuResultComponent 
              result={sajuResult} 
              aiReport={null} 
              isAiAnalyzing={false} 
              userName={userName} 
              userInput={sajuInput} 
              onReset={() => {}} 
              hideAiForm={true}
            />
          </div>
        )}

        {aiReport && (
        <div className="flex flex-col space-y-8">
          <div className="glass-card p-6 sm:p-8 border-violet-500/20 shadow-[0_0_15px_rgba(139,92,246,0.1)] mb-4">
            <h3 className="text-2xl font-bold text-center text-violet-300 mb-6 border-b border-violet-500/30 pb-4">
              <Star className="inline-block mr-2 w-6 h-6 text-amber-400" />
              오행 에너지 밸런스
            </h3>
            {sajuResult && <ElementRadarChart balance={sajuResult.elementBalance} dayMasterElement={sajuResult.dayMasterElement} favorableElement={sajuResult.favorableElement} />}
          </div>

          <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
            <h3 className="text-2xl font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
              <Sparkles size={24} className="text-amber-400" />
              1. 핵심 기질
            </h3>
            <MarkdownRenderer content={aiReport.core_trait || ''} />
          </div>
          
          <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
            <h3 className="text-2xl font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
              <Sparkles size={24} className="text-blue-400" />
              2. 직업 및 진로적성 (사회적 자아)
            </h3>
            <MarkdownRenderer content={aiReport.career_aptitude || ''} />
          </div>
          
          <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
            <h3 className="text-2xl font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
              <Heart size={24} className="text-pink-400" />
              3. 연애 및 애착유형 (관계심리)
            </h3>
            <MarkdownRenderer content={aiReport.relationship_attachment || ''} />
          </div>
          
          <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.5s" }}>
            <h3 className="text-2xl font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
              <TrendingUp size={24} className="text-emerald-400" />
              4. 스트레스와 무의식적 방어기제
            </h3>
            <MarkdownRenderer content={aiReport.stress_defense || ''} />
          </div>

          <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.6s" }}>
            <h3 className="text-2xl font-bold text-white/90 flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
              <TrendingUp size={24} className="text-indigo-400" />
              5. 시기별 에너지 흐름 (대운과 세운)
            </h3>
            <MarkdownRenderer content={aiReport.energy_flow || ''} />
          </div>

          <div className="glass-card p-6 sm:p-8 space-y-4 animate-fade-in-up bg-violet-900/20 border-violet-500/40 shadow-[0_0_20px_rgba(139,92,246,0.15)]" style={{ animationDelay: "0.7s" }}>
            <h3 className="text-2xl font-bold text-violet-300 flex items-center gap-2 border-b border-violet-500/30 pb-3 mb-4">
              <Gem size={24} className="text-violet-400" />
              6. 성장을 위한 처방전 (솔루션)
            </h3>
            <MarkdownRenderer content={aiReport.solution || ''} />
          </div>
        </div>
      )}
      </div>

      <div className="no-print flex flex-col sm:flex-row gap-4 justify-center mt-12 pt-8 border-t border-white/10">
        <button
          onClick={handleDownloadImage}
          disabled={isImageLoading}
          className="btn-primary flex-1 max-w-xs flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isImageLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
          {isImageLoading ? '이미지 생성 중...' : '이미지로 저장'}
        </button>
        <button
          onClick={() => setIsEmailModalOpen(true)}
          className="glass-card px-6 py-3 flex-1 max-w-xs flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
        >
          <Mail className="w-5 h-5" />
          이메일로 받기
        </button>
      </div>

      {/* ── 안내 문구 및 다시 분석하기 ── */}
      <div className="no-print text-center space-y-4 pt-10 pb-8">
        <p className="text-xs text-white/30">
          ※ 이 분석은 전통 명리학과 심리학 기제를 바탕으로 생성된 결과입니다.
        </p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="inline-flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 transition-colors"
        >
          <RotateCcw size={14} />
          다시 분석하기
        </button>
      </div>

      {isEmailModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-card w-full max-w-md p-6 relative">
            <h3 className="text-xl font-bold text-white mb-4">리포트 이메일로 받기</h3>
            <form onSubmit={handleSendEmail} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">이메일 주소</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field w-full bg-slate-900/50"
                  placeholder="example@email.com"
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsEmailModalOpen(false)}
                  className="flex-1 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="flex-1 px-4 py-2 rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSendingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                  {isSendingEmail ? '전송 중...' : '보내기'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* 이미지 저장 중 오버레이 */}
      {isImageLoading && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-[100] p-4">
          <div className="glass-card p-8 flex flex-col items-center space-y-4 max-w-sm w-full animate-in fade-in zoom-in duration-300">
            <Loader2 className="w-12 h-12 text-violet-400 animate-spin" />
            <h3 className="text-xl font-bold text-white text-center mt-2">이미지 생성 중...</h3>
            <p className="text-sm text-slate-300 text-center leading-relaxed">
              방대한 분량의 심층 리포트를<br/>고해상도 이미지로 변환하고 있습니다.<br/>
              <span className="text-amber-400/80 text-xs mt-2 block">기기 성능에 따라 최대 10초 정도 소요될 수 있습니다.</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-20"><Loader2 className="w-8 h-8 text-violet-400 animate-spin" /></div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
