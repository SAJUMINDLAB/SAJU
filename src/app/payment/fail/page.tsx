'use client';

import { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';

function PaymentFailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const code = searchParams.get('code');
  const message = searchParams.get('message');

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
      <div className="glass-card p-8 md:p-12 w-full max-w-lg text-center space-y-6 animate-in fade-in slide-in-from-bottom-4">
        <div className="inline-flex items-center justify-center p-4 bg-red-500/10 rounded-full mb-2">
          <AlertCircle className="w-16 h-16 text-red-400" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">결제에 실패했습니다</h1>
          <p className="text-slate-300">
            {message || '알 수 없는 이유로 결제가 실패했습니다.'}
          </p>
          {code && <p className="text-xs text-slate-500 mt-2">에러 코드: {code}</p>}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-white/10">
          <button
            onClick={() => router.push('/')}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            처음으로
          </button>
          <button
            onClick={() => router.back()}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            다시 시도하기
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-20"><AlertCircle className="w-8 h-8 text-red-400" /></div>}>
      <PaymentFailContent />
    </Suspense>
  );
}
