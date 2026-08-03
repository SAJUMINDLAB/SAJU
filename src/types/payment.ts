/**
 * 결제 관련 타입 정의
 *
 * Toss Payments 연동에 필요한 주문/결제 데이터 구조를 정의합니다.
 */

/** 심층 분석 상품 가격 (원) */
export const DEEP_ANALYSIS_PRICE = 14900;

/** 주문 정보 — 결제 요청 시 생성 */
export interface PaymentOrder {
  orderId: string;
  amount: number;
  productName: string;
  customerName: string;
  customerPhone: string;
}

/** 토스 결제 승인 API 응답 (핵심 필드만 추출) */
export interface TossPaymentConfirmResult {
  paymentKey: string;
  orderId: string;
  status: string; // "DONE" | "CANCELED" | ...
  totalAmount: number;
  method: string; // "카드" | "계좌이체" | ...
  approvedAt: string; // ISO 8601
}

/** 결제 승인 API 요청 바디 */
export interface PaymentConfirmRequest {
  paymentKey: string;
  orderId: string;
  amount: number;
  sajuInput?: import("./saju").SajuInput;
}

/** 결제 상태 */
export type PaymentStatus = "pending" | "confirmed" | "failed" | "canceled";

/**
 * 고유 주문번호 생성 유틸
 * 형식: SAJU_yyyyMMdd_HHmmss_랜덤5자리
 */
export function generateOrderId(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `SAJU_${datePart}_${timePart}_${randomPart}`;
}
