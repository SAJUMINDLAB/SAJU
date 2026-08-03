import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getServiceSupabase } from "@/lib/supabase";
import { getShortSummaryData } from "@/lib/saju/analysis";
import { STEM_ELEMENT_MAP, ELEMENT_KOREAN } from "@/lib/saju/constants";

export async function POST(request: NextRequest) {
  try {
    const { email, resultId } = await request.json();

    if (!email || !resultId) {
      return NextResponse.json(
        { success: false, error: "이메일 주소 또는 결과 ID가 누락되었습니다." },
        { status: 400 }
      );
    }

    // 1. Supabase에서 결과 데이터 가져오기
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('saju_results')
      .select('*')
      .eq('id', resultId)
      .single();

    if (error || !data) {
      console.error("Supabase fetch error:", error);
      return NextResponse.json(
        { success: false, error: "분석 결과를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const { user_name, ai_report, saju_result } = data;

    // 2. Nodemailer 트랜스포터 설정
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 3. 마크다운 제거 및 이메일 HTML 생성
    const reportUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/result/${resultId}`;
    
    // 마크다운 문법 제거 후 문단으로 나누어 렌더링
    const formatText = (text: string) => {
      if (!text) return '';
      let clean = text.replace(/\*\*(.*?)\*\*/g, '$1'); // 볼드체 해제
      clean = clean.replace(/###\s*(.*)/g, '$1'); // 헤딩 해제
      clean = clean.replace(/>\s*(.*)/g, '$1'); // 인용구 해제
      return clean.split('\n').map(line => line.trim() ? `<p style="margin-bottom: 12px; line-height: 1.6;">${line}</p>` : '<br/>').join('');
    };

    // 요약 데이터 추출
    const dayPillarHanja = `${saju_result.chart.dayPillar.heavenlyStem}${saju_result.chart.dayPillar.earthlyBranch}`;
    const dayMaster = saju_result.chart.dayPillar.heavenlyStem;
    const dayMasterElement = STEM_ELEMENT_MAP[dayMaster];
    const daewunHanja = `${saju_result.currentDaewun.pillar.heavenlyStem}${saju_result.currentDaewun.pillar.earthlyBranch}`;
    
    const summary = getShortSummaryData(
      dayPillarHanja,
      dayMaster,
      dayMasterElement,
      saju_result.chart.monthPillar?.earthlyBranch || "子",
      saju_result.favorableElement,
      daewunHanja,
      saju_result.currentDaewun.ageStart
    );

    const htmlContent = `
      <div style="font-family: 'Malgun Gothic', sans-serif; max-w-2xl: 600px; margin: 0 auto; padding: 20px; color: #333; background-color: #f9f9fb;">
        <div style="background-color: #ffffff; padding: 40px; border-radius: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
          <h1 style="color: #6d28d9; text-align: center; margin-bottom: 10px;">사주마인드랩</h1>
          <h2 style="text-align: center; color: #1e293b; margin-bottom: 30px;">${user_name}님의 심층 분석 리포트</h2>
          
          <div style="background-color: #f8fafc; border-left: 4px solid #8b5cf6; padding: 16px; margin-bottom: 30px; border-radius: 4px;">
            <p style="margin: 0; color: #475569; font-size: 14px; line-height: 1.6;">안녕하세요. 사주심리연구소 사주마인드랩(Saju Mind Lab)입니다.<br/><br/>본 메일은 고객님이 입력해 주신 명리학적 데이터를 바탕으로, 심리학적 기제를 정밀하게 분석한 '심층 사주 심리 리포트' 전문입니다.<br/>이 분석 결과가 고객님 스스로의 내면을 이해하고 더 나은 방향으로 나아가는 데 의미 있는 나침반이 되기를 바랍니다.<br/><br/>사주마인드랩과 함께해 주셔서 감사합니다.</p>
            <div style="text-align: center; margin-top: 16px;">
              <a href="${reportUrl}" style="display: inline-block; background-color: #8b5cf6; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">웹에서 다시보기</a>
            </div>
          </div>

          <div style="margin-bottom: 40px; padding: 20px; background-color: #f1f5f9; border-radius: 8px;">
            <h3 style="color: #1e293b; margin-top: 0; text-align: center;">기본 명식 요약</h3>
            <table style="width: 100%; text-align: center; border-collapse: collapse; margin-bottom: 20px; background: white;">
              <thead>
                <tr style="background-color: #e2e8f0;">
                  <th style="padding: 10px; border: 1px solid #cbd5e1; width: 25%;">시주(시간)</th>
                  <th style="padding: 10px; border: 1px solid #cbd5e1; width: 25%;">일주(나)</th>
                  <th style="padding: 10px; border: 1px solid #cbd5e1; width: 25%;">월주(사회)</th>
                  <th style="padding: 10px; border: 1px solid #cbd5e1; width: 25%;">년주(조상)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold;">${saju_result.chart?.timePillar?.heavenlyStemKorean || '?'}</td>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold; background-color: #fdf4ff;">${saju_result.chart?.dayPillar?.heavenlyStemKorean || ''}</td>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold;">${saju_result.chart?.monthPillar?.heavenlyStemKorean || ''}</td>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold;">${saju_result.chart?.yearPillar?.heavenlyStemKorean || ''}</td>
                </tr>
                <tr>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold;">${saju_result.chart?.timePillar?.earthlyBranchKorean || '?'}</td>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold; background-color: #fdf4ff;">${saju_result.chart?.dayPillar?.earthlyBranchKorean || ''}</td>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold;">${saju_result.chart?.monthPillar?.earthlyBranchKorean || ''}</td>
                  <td style="padding: 15px; border: 1px solid #cbd5e1; font-size: 18px; font-weight: bold;">${saju_result.chart?.yearPillar?.earthlyBranchKorean || ''}</td>
                </tr>
              </tbody>
            </table>
            <p style="text-align: center; color: #475569; font-size: 14px; margin: 0;">
              내 오행 구성: 목(${saju_result.elementBalance?.wood || 0}) 화(${saju_result.elementBalance?.fire || 0}) 토(${saju_result.elementBalance?.earth || 0}) 금(${saju_result.elementBalance?.metal || 0}) 수(${saju_result.elementBalance?.water || 0})
            </p>
          </div>

          <div style="margin-bottom: 40px; padding: 25px; border-radius: 12px; background: linear-gradient(135deg, #fffbeb 0%, #f3e8ff 100%); border: 1px solid #fde68a;">
            <h3 style="color: #92400e; margin-top: 0; margin-bottom: 20px;">✨ 핵심 요약</h3>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
              <tr>
                <td style="width: 33%; text-align: center; border-right: 1px solid rgba(0,0,0,0.1); padding: 0 10px;">
                  <p style="margin: 0; color: #475569; font-size: 12px;">나의 일간</p>
                  <p style="margin: 5px 0 0; font-size: 24px; font-weight: bold; color: #1e293b;">
                    ${dayPillarHanja} <span style="font-size: 14px; font-weight: normal; color: #64748b;">(${saju_result.chart.dayPillar.heavenlyStemKorean}${saju_result.chart.dayPillar.earthlyBranchKorean})</span>
                  </p>
                  <p style="margin: 5px 0 0; color: #6366f1; font-size: 14px; font-weight: bold;">${ELEMENT_KOREAN[dayMasterElement as keyof typeof ELEMENT_KOREAN]}</p>
                </td>
                <td style="width: 33%; text-align: center; border-right: 1px solid rgba(0,0,0,0.1); padding: 0 10px;">
                  <p style="margin: 0; color: #475569; font-size: 12px;">이로운 오행 (용신)</p>
                  <p style="margin: 5px 0 0; font-size: 24px; font-weight: bold; color: #1e293b;">
                    ${saju_result.favorableElement === 'wood' ? '木' : saju_result.favorableElement === 'fire' ? '火' : saju_result.favorableElement === 'earth' ? '土' : saju_result.favorableElement === 'metal' ? '金' : '水'}
                  </p>
                  <p style="margin: 5px 0 0; color: #f59e0b; font-size: 14px; font-weight: bold;">${ELEMENT_KOREAN[saju_result.favorableElement as keyof typeof ELEMENT_KOREAN]}</p>
                </td>
                <td style="width: 33%; text-align: center; padding: 0 10px;">
                  <p style="margin: 0; color: #475569; font-size: 12px;">현재 대운</p>
                  <p style="margin: 5px 0 0; font-size: 24px; font-weight: bold; color: #1e293b;">
                    ${daewunHanja} <span style="font-size: 14px; font-weight: normal; color: #64748b;">(${saju_result.currentDaewun.pillar.heavenlyStemKorean}${saju_result.currentDaewun.pillar.earthlyBranchKorean})</span>
                  </p>
                  <p style="margin: 5px 0 0; color: #3b82f6; font-size: 14px; font-weight: bold;">${summary.ageStart}~${saju_result.currentDaewun.ageEnd}세</p>
                </td>
              </tr>
            </table>

            <div style="background-color: rgba(255,255,255,0.7); padding: 15px; border-radius: 8px; font-size: 14px;">
              <p style="margin-top: 0; color: #334155; line-height: 1.6;">${summary.season}에 태어난 <strong>${summary.dayPillar}(${saju_result.chart.dayPillar.heavenlyStemKorean}${saju_result.chart.dayPillar.earthlyBranchKorean})</strong> — 당신은 '${summary.dayPillarKeyword}' 기운을 타고났습니다. ${summary.dayMasterDescription}</p>
              <p style="color: #334155; line-height: 1.6;">사주의 전반적인 균형을 바로잡고 삶에 강력한 긍정적 에너지를 불어넣어 주는 핵심 열쇠인 용신(用神)은 바로 <strong>'${summary.favorableKr}(${summary.favorableHanja})'</strong> 기운입니다. ${summary.yongshinSummary}</p>
              <p style="margin-bottom: 0; color: #334155; line-height: 1.6;">현재 ${summary.ageStart}세부터 시작된 <strong>${summary.daewunPillar}(${saju_result.currentDaewun.pillar.heavenlyStemKorean}${saju_result.currentDaewun.pillar.earthlyBranchKorean})</strong> 대운의 거대한 흐름 속에 놓여 있습니다.</p>
            </div>
          </div>

          <div style="margin-bottom: 40px;">
            <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">1. 핵심 기질 분석</h3>
            ${formatText(ai_report.core_trait || '')}
          </div>

          <div style="margin-bottom: 40px;">
            <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">2. 직업 및 진로적성</h3>
            ${formatText(ai_report.career_aptitude || '')}
          </div>

          <div style="margin-bottom: 40px;">
            <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">3. 연애 및 애착유형</h3>
            ${formatText(ai_report.relationship_attachment || '')}
          </div>

          <div style="margin-bottom: 40px;">
            <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">4. 스트레스 방어기제</h3>
            ${formatText(ai_report.stress_defense || '')}
          </div>

          <div style="margin-bottom: 40px;">
            <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">5. 시기별 에너지 흐름</h3>
            ${formatText(ai_report.energy_flow || '')}
          </div>

          <div style="margin-bottom: 40px;">
            <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">6. 성장을 위한 처방전</h3>
            ${formatText(ai_report.solution || '')}
          </div>

          <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px;">
            &copy; 사주마인드랩. All rights reserved.
          </div>
        </div>
      </div>
    `;

    // 4. 이메일 전송
    await transporter.sendMail({
      from: `"사주마인드랩" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `[사주마인드랩] ${user_name}님의 심층 분석 리포트가 도착했습니다.`,
      html: htmlContent,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Email Send Error:", error);
    return NextResponse.json(
      { success: false, error: "이메일 발송 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
