/**
 * 이메일/카카오톡 발송 API 라우트
 *
 * AI 분석 리포트 PDF를 사용자에게 전달합니다.
 * 1차: Resend(이메일) 발송
 * 2차: 카카오 알림톡 + PDF 다운로드 링크 (추후 확장)
 */

import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

interface SendRequest {
  to: string; // 이메일 주소
  userName: string;
  pdfBase64: string; // PDF 파일의 Base64 인코딩
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "서버 설정 에러: 이메일 발송 키가 없습니다." },
        { status: 500 }
      );
    }
    const resend = new Resend(apiKey);
    const body: SendRequest = await request.json();
    const { to, userName, pdfBase64 } = body;

    if (!to || !userName || !pdfBase64) {
      return NextResponse.json(
        { success: false, error: "발송에 필요한 정보가 누락되었습니다." },
        { status: 400 }
      );
    }

    // Base64를 Buffer로 변환
    const pdfBuffer = Buffer.from(pdfBase64, "base64");

    // Resend API로 이메일 발송
    const { data, error } = await resend.emails.send({
      from: "사주심리 <noreply@resend.dev>", // 추후 커스텀 도메인으로 변경
      to: [to],
      subject: `${userName}님의 AI 사주 심리 분석 리포트`,
      html: `
        <div style="font-family: 'Apple SD Gothic Neo', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="color: #7c3aed; font-size: 24px;">사주심리</h1>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">
            안녕하세요, <strong>${userName}</strong>님!
          </p>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">
            요청하신 AI 사주 심리 분석 리포트를 첨부파일로 보내드립니다.
          </p>
          <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
            ※ 이 분석은 전통 명리학과 심리학 기제를 바탕으로 AI가 생성한 결과입니다.
          </p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">
            © 2024 사주심리 — AI 사주 심리 분석 서비스
          </p>
        </div>
      `,
      attachments: [
        {
          filename: `사주심리_분석리포트_${userName}.pdf`,
          content: pdfBuffer,
        },
      ],
    });

    if (error) {
      console.error("[이메일 발송 실패]", error);
      return NextResponse.json(
        { success: false, error: "이메일 발송에 실패했습니다." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: { emailId: data?.id } });
  } catch (error) {
    console.error("[발송 API 에러]", error);
    return NextResponse.json(
      { success: false, error: "리포트 발송 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
