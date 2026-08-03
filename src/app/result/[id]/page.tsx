import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getServiceSupabase } from '@/lib/supabase';
import SajuResultComponent from '@/components/SajuResult';
import Link from 'next/link';
import { Home } from 'lucide-react';

export const metadata: Metadata = {
  title: '사주심리랩 - 나의 분석 리포트',
  description: '나만의 심층 사주심리 분석 리포트입니다.',
};

export default async function ResultPage({ params }: { params: { id: string } }) {
  const { id } = params;

  // Supabase에서 결과 데이터 조회
  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('saju_results')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    console.error("Result fetch error:", error);
    notFound(); // 404 페이지로 이동
  }

  const { user_name, user_input, saju_result, ai_report } = data;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans pb-20">
      {/* 상단 네비게이션 */}
      <div className="no-print bg-slate-900/50 border-b border-white/5 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">
            사주심리랩
          </h1>
          <Link href="/" className="text-sm text-slate-400 hover:text-white flex items-center gap-2 transition-colors">
            <Home size={16} />
            새로 분석하기
          </Link>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-8">
        <div className="text-center space-y-2 mb-8 animate-fade-in-up">
          <h2 className="text-2xl font-bold text-white">
            <span className="text-violet-400">{user_name}</span>님의 심층 분석 리포트
          </h2>
          <p className="text-sm text-slate-400">
            이 링크를 저장해두시면 언제든 다시 보실 수 있습니다.
          </p>
        </div>

        {/* 결과 컴포넌트 렌더링 */}
        <SajuResultComponent
          result={saju_result}
          aiReport={ai_report}
          isAiAnalyzing={false}
          userName={user_name}
          userInput={user_input}
          onReset={() => {}}
          hideAiForm={true} // 결제 폼 숨기기
        />
      </div>
    </div>
  );
}
