/**
 * 사주 계산 API 엔드포인트
 *
 * POST /api/saju
 * - 사용자 입력 데이터를 받아 사주 팔자를 계산하고 분석 결과를 반환합니다.
 * - 입력값 유효성 검증 → 사주 계산 → 분석 텍스트 생성 → JSON 응답
 */

import { NextRequest, NextResponse } from "next/server";
import { calculateSajuChart, calculateElementBalance, calculateFavorableElement, calculateCurrentDaewun } from "@/lib/saju/calculator";
import { getPersonalityAnalysis, getRelationshipAnalysis, getOverallAdvice } from "@/lib/saju/analysis";
import { HEAVENLY_STEMS } from "@/lib/saju/constants";
import type { SajuInput, SajuApiResponse, SajuApiError } from "@/types/saju";
import { appendCustomerToSheet } from "@/lib/google-sheets";

export async function POST(request: NextRequest) {
  try {
    const body: SajuInput = await request.json();

    // ── 1. 입력값 유효성 검증 ──
    const validationError = validateInput(body);
    if (validationError) {
      return NextResponse.json<SajuApiError>(
        { success: false, error: validationError },
        { status: 400 }
      );
    }

    // ── 2. 생년월일 파싱 ──
    const [year, month, day] = body.birthDate.split("-").map(Number);
    if (!year || !month || !day) {
      return NextResponse.json<SajuApiError>(
        { success: false, error: "생년월일 형식이 올바르지 않습니다. (YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    // ── 3. 사주 원국 계산 ──
    const chart = calculateSajuChart(
      year,
      month,
      day,
      body.birthHour,
      body.calendarType
    );

    // ── 4. 분석 결과 생성 ──
    const dayMaster = chart.dayPillar.heavenlyStem;
    const dayMasterElement = chart.dayPillar.stemElement;
    const elementBalance = calculateElementBalance(chart);

    // 60갑자 일주 라벨 생성 (예: "무인일주(戊寅)")
    const dayPillarLabel = `${chart.dayPillar.heavenlyStemKorean}${chart.dayPillar.earthlyBranchKorean}일주(${chart.dayPillar.heavenlyStem}${chart.dayPillar.earthlyBranch})`;

    // 메인(가장 강한) 오행 찾기
    const elementEntries = Object.entries(elementBalance) as [string, number][];
    const dominantElement = elementEntries.reduce((a, b) => a[1] >= b[1] ? a : b)[0] as import("@/types/saju").FiveElement;

    const personalityAnalysis = getPersonalityAnalysis(dayMaster);
    const relationshipAnalysis = getRelationshipAnalysis(dayMasterElement, body.relationshipStatus);
    const overallAdvice = getOverallAdvice(elementBalance);

    const favorableElement = calculateFavorableElement(elementBalance, dayMasterElement);
    const currentAge = new Date().getFullYear() - year + 1; // 한국 나이 근사치
    const currentDaewun = calculateCurrentDaewun(chart.yearPillar, chart.monthPillar, body.gender, currentAge);

    // ── 5. 응답 반환 ──
    const responseData: SajuApiResponse = {
      success: true,
      data: {
        chart,
        dayMaster,
        dayMasterElement,
        dayPillarLabel,
        dominantElement,
        elementBalance,
        personalityAnalysis,
        relationshipAnalysis,
        overallAdvice,
        favorableElement,
        currentDaewun,
      },
    };

    // ── 5. 무료 분석 진입 시 구글 시트 DB 저장 ──
    // 결제가 안 되더라도 고객 DB를 확보하기 위해 백그라운드(await 없이)에서 저장 시도
    appendCustomerToSheet("무료조회", 0, body).catch((err) => {
      console.error("[무료조회 DB 저장 실패]", err);
    });

    return NextResponse.json(responseData);
  } catch (error) {
    // 예상치 못한 서버 에러 처리
    console.error("[사주 API 에러]", error);

    const errorMessage =
      error instanceof Error
        ? error.message
        : "사주 계산 중 알 수 없는 오류가 발생했습니다.";

    return NextResponse.json<SajuApiError>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

// ─────────────────────────────────────────────
// 🛡️ 유효성 검증
// ─────────────────────────────────────────────

function validateInput(input: SajuInput): string | null {
  if (!input.name || input.name.trim().length === 0) {
    return "이름을 입력해 주세요.";
  }

  if (!["male", "female"].includes(input.gender)) {
    return "성별을 선택해 주세요.";
  }

  if (!["solar", "lunar", "lunar_leap"].includes(input.calendarType)) {
    return "달력 종류를 선택해 주세요.";
  }

  if (!input.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.birthDate)) {
    return "생년월일을 올바른 형식(YYYY-MM-DD)으로 입력해 주세요.";
  }

  // 날짜 범위 체크 (1900~2050)
  const year = parseInt(input.birthDate.split("-")[0], 10);
  if (year < 1900 || year > 2050) {
    return "생년월일은 1900년~2050년 사이만 지원합니다.";
  }

  if (input.birthHour !== null && (input.birthHour < 0 || input.birthHour > 23)) {
    return "태어난 시간은 0~23시 사이여야 합니다.";
  }

  if (!["single", "couple", "unmarried", "married"].includes(input.relationshipStatus)) {
    return "현재 상태를 선택해 주세요.";
  }

  if (!input.phone || !/^01[016789]-?\d{3,4}-?\d{4}$/.test(input.phone)) {
    return "올바른 휴대폰 번호를 입력해 주세요.";
  }

  // 이메일은 선택 사항이므로, 입력된 경우에만 정규식 검사
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    return "올바른 이메일 주소를 입력해 주세요.";
  }

  return null; // 유효성 통과
}
