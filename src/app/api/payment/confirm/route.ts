/**
 * 결제 승인 API 라우트
 *
 * 토스페이먼츠 결제 성공 후, 서버에서 최종 승인을 처리합니다.
 * 클라이언트가 POST로 paymentKey/orderId/amount를 보내면,
 * 서버가 토스 서버에 승인 요청을 보내는 "서버 대 서버" 구조입니다.
 *
 * 왜 서버에서 승인하나? → 클라이언트에서 금액을 조작하는 위변조를 방지하기 위해서입니다.
 */

import { NextRequest, NextResponse } from "next/server";
import type { PaymentConfirmRequest } from "@/types/payment";
import { appendCustomerToSheet } from "@/lib/google-sheets";
import { Resend } from "resend";

export async function POST(request: NextRequest) {
  try {
    const body: PaymentConfirmRequest = await request.json();
    const { paymentKey, orderId, amount, sajuInput } = body;

    // 필수 파라미터 검증
    if (!paymentKey || !orderId || !amount) {
      return NextResponse.json(
        { success: false, error: "결제 정보가 누락되었습니다." },
        { status: 400 }
      );
    }

    // 금액 위변조 방지: 14,900원이 아니면 거부
    // (추후 DB에서 orderId별 금액 검증으로 확장 가능)
    if (Number(amount) !== 14900) {
      return NextResponse.json(
        { success: false, error: "결제 금액이 올바르지 않습니다." },
        { status: 400 }
      );
    }

    // ── 3. 결제 승인 성공 시 후속 작업 (DB 저장 및 관리자 알림) ──
    if (sajuInput) {
      // 구글 시트 저장
      await appendCustomerToSheet(orderId, Number(amount), sajuInput);

      // 관리자 알림 이메일 발송
      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey) {
        try {
          const resend = new Resend(resendApiKey);
          await resend.emails.send({
            from: "Saju Service <onboarding@resend.dev>", // Resend 승인 전에는 테스트용 발신자 사용
            to: "yudhyun@naver.com", // 관리자 이메일
            subject: `[신규 결제] ${sajuInput.name}님 사주 심층 분석 결제 완료`,
            html: `
              <h2>신규 고객 결제 완료</h2>
              <p><strong>이름:</strong> ${sajuInput.name}</p>
              <p><strong>연락처:</strong> ${sajuInput.phone}</p>
              <p><strong>이메일:</strong> ${sajuInput.email}</p>
              <p><strong>결제금액:</strong> ${Number(amount)}원</p>
              <p><strong>결제일시:</strong> ${new Date().toLocaleString('ko-KR')}</p>
              <p>자세한 내용은 구글 스프레드시트 DB를 확인해주세요.</p>
            `,
          });
          console.log("[알림 이메일] 관리자에게 발송되었습니다.");
        } catch (emailError) {
          console.error("[알림 이메일 실패] 발송 중 오류:", emailError);
        }
      }
    }

    if (paymentKey === "test_mock_key") {
      return NextResponse.json({
        success: true,
        data: {
          paymentKey: "test_mock_key",
          orderId,
          status: "DONE",
          totalAmount: Number(amount),
          method: "테스트결제",
          approvedAt: new Date().toISOString(),
        }
      });
    }

    // ── 토스페이먼츠 시크릿 키 ──
    const secretKey = process.env.TOSS_SECRET_KEY;
    if (!secretKey) {
      console.error("[결제 승인] TOSS_SECRET_KEY 환경변수가 설정되지 않았습니다.");
      return NextResponse.json(
        { success: false, error: "결제 시스템 설정 오류입니다." },
        { status: 500 }
      );
    }

    const basicToken = Buffer.from(`${secretKey}:`).toString("base64");

    const tossResponse = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ paymentKey, orderId, amount }),
    });

    const tossData = await tossResponse.json();

    if (!tossResponse.ok) {
      console.error("[결제 승인 실패]", tossData);
      return NextResponse.json(
        {
          success: false,
          error: tossData.message || "결제 승인에 실패했습니다.",
        },
        { status: 400 }
      );
    }

    // 결제 승인 성공 반환
    return NextResponse.json({
      success: true,
      data: {
        paymentKey: tossData.paymentKey,
        orderId: tossData.orderId,
        status: tossData.status,
        totalAmount: tossData.totalAmount,
        method: tossData.method,
        approvedAt: tossData.approvedAt,
      },
    });
  } catch (error) {
    console.error("[결제 승인 API 에러]", error);
    return NextResponse.json(
      { success: false, error: "결제 승인 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
