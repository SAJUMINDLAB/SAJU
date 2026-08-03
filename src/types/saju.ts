/**
 * 사주 분석 서비스 - 타입 정의
 * 폼 입력, 계산 결과, API 응답 등 모든 타입을 중앙에서 관리합니다.
 */

// ─────────────────────────────────────────────
// 📋 사용자 입력 관련 타입
// ─────────────────────────────────────────────

/** 달력 종류 */
export type CalendarType = "solar" | "lunar" | "lunar_leap";

/** 성별 */
export type Gender = "male" | "female";

/** 현재 관계 상태 */
export type RelationshipStatus = "single" | "couple" | "unmarried" | "married";

/** 사용자 입력 폼 데이터 */
export interface SajuInput {
  name: string;
  gender: Gender;
  calendarType: CalendarType;
  birthDate: string; // YYYY-MM-DD 형식
  birthHour: number | null; // 0~23, null이면 '모름'
  relationshipStatus: RelationshipStatus;
  phone: string;
  email: string;

  // ── 2단계 추가 질문 (AI 분석용) ──
  concern?: string; // 현재 직면한 가장 큰 고민
  stressRelief?: string; // 평소 스트레스 대처 방안
  energyLevel?: string; // 최근의 심리적 에너지 상태
  mbti?: string; // MBTI 성격 유형
}

// ─────────────────────────────────────────────
// 🏛️ 사주 계산 결과 관련 타입
// ─────────────────────────────────────────────

/** 오행(五行) */
export type FiveElement = "wood" | "fire" | "earth" | "metal" | "water";

/** 사주 기둥 하나 (천간 + 지지) */
export interface Pillar {
  heavenlyStem: string;       // 천간 (甲, 乙, 丙, ...)
  earthlyBranch: string;      // 지지 (子, 丑, 寅, ...)
  heavenlyStemKorean: string;  // 한글 천간 (갑, 을, 병, ...)
  earthlyBranchKorean: string; // 한글 지지 (자, 축, 인, ...)
  stemElement: FiveElement;    // 천간의 오행
  branchElement: FiveElement;  // 지지의 오행
}

/** 사주 원국 (4기둥 = 8글자) */
export interface SajuChart {
  yearPillar: Pillar;   // 년주 (年柱)
  monthPillar: Pillar;  // 월주 (月柱)
  dayPillar: Pillar;    // 일주 (日柱)
  timePillar: Pillar | null; // 시주 (時柱) - 시간 모를 경우 null
}

/** 오행 분포 분석 */
export interface ElementBalance {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
}

/** 사주 분석 결과 전체 */
export interface SajuResult {
  chart: SajuChart;
  dayMaster: string;          // 일간 (日干) - 나를 대표하는 천간
  dayMasterElement: FiveElement;
  dayPillarLabel: string;     // 60갑자 일주 이름 (예: "무인일주(戊寅)")
  dominantElement: FiveElement; // 메인(가장 강한) 오행
  elementBalance: ElementBalance;
  personalityAnalysis: string;
  relationshipAnalysis: string;
  overallAdvice: string;
  favorableElement: FiveElement;
  currentDaewun: {
    pillar: Pillar;
    ageStart: number;
    ageEnd: number;
    description: string;
  };
}

// ─────────────────────────────────────────────
// 🤖 AI 심층 분석 결과 타입 (2단계)
// ─────────────────────────────────────────────

export interface SajuAIReport {
  core_trait: string; // 핵심 기질
  career_aptitude: string; // 직업 및 진로적성 (사회적 자아)
  relationship_attachment: string; // 연애 및 애착유형 (관계심리)
  stress_defense: string; // 스트레스와 무의식적 방어기제
  energy_flow: string; // 시기별 에너지 흐름 (대운과 세운)
  solution: string; // 성장을 위한 처방전 (솔루션)
}

// ─────────────────────────────────────────────
// 🔗 API 응답 타입
// ─────────────────────────────────────────────

/** API 성공 응답 */
export interface SajuApiResponse {
  success: true;
  data: SajuResult;
}

/** API 에러 응답 */
export interface SajuApiError {
  success: false;
  error: string;
}

/** API 응답 유니온 타입 */
export type SajuApiResult = SajuApiResponse | SajuApiError;
