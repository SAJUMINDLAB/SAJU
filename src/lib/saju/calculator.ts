/**
 * 사주 팔자 계산 핵심 로직
 *
 * korean-lunar-calendar 라이브러리로 음양력 변환 및 간지 정보를 가져오고,
 * 직접 구현한 로직으로 시주(時柱)를 계산합니다.
 *
 * ※ 학파에 따라 자시(子時) 처리 방식이 다를 수 있으며,
 *   본 구현은 야자시(夜子時: 23~24시는 다음 날로 처리)를 기준으로 합니다.
 */

import KoreanLunarCalendar from "korean-lunar-calendar";
import {
  HEAVENLY_STEMS,
  HEAVENLY_STEMS_KR,
  EARTHLY_BRANCHES,
  EARTHLY_BRANCHES_KR,
  STEM_ELEMENT_MAP,
  BRANCH_ELEMENT_MAP,
  HOUR_TO_BRANCH_INDEX,
  DAY_STEM_TO_HOUR_STEM_START,
} from "./constants";
import type {
  CalendarType,
  Pillar,
  SajuChart,
  ElementBalance,
  FiveElement,
  Gender,
} from "@/types/saju";

// ─────────────────────────────────────────────
// 🔧 헬퍼 함수
// ─────────────────────────────────────────────

/**
 * 천간 인덱스와 지지 인덱스로 Pillar 객체를 생성합니다.
 */
function createPillar(stemIndex: number, branchIndex: number): Pillar {
  // 음수 방지를 위해 모듈러 연산
  const si = ((stemIndex % 10) + 10) % 10;
  const bi = ((branchIndex % 12) + 12) % 12;

  const stem = HEAVENLY_STEMS[si];
  const branch = EARTHLY_BRANCHES[bi];

  return {
    heavenlyStem: stem,
    earthlyBranch: branch,
    heavenlyStemKorean: HEAVENLY_STEMS_KR[si],
    earthlyBranchKorean: EARTHLY_BRANCHES_KR[bi],
    stemElement: STEM_ELEMENT_MAP[stem],
    branchElement: BRANCH_ELEMENT_MAP[branch],
  };
}

/**
 * 양력 날짜를 음력으로 변환하여 간지 정보를 가져옵니다.
 * 이미 음력이면 그대로 사용합니다.
 */
function getCalendarInfo(
  year: number,
  month: number,
  day: number,
  calendarType: CalendarType
) {
  const calendar = new KoreanLunarCalendar();

  if (calendarType === "solar") {
    // 양력 → 음력 변환
    const valid = calendar.setSolarDate(year, month, day);
    if (!valid) {
      throw new Error(`유효하지 않은 양력 날짜입니다: ${year}-${month}-${day}`);
    }
  } else {
    // 음력 직접 입력 (윤달 여부 포함)
    const isLeap = calendarType === "lunar_leap";
    const valid = calendar.setLunarDate(year, month, day, isLeap);
    if (!valid) {
      throw new Error(`유효하지 않은 음력 날짜입니다: ${year}-${month}-${day}${isLeap ? " (윤달)" : ""}`);
    }
  }

  return calendar;
}

// ─────────────────────────────────────────────
// 📐 사주 기둥 계산
// ─────────────────────────────────────────────

/**
 * 연주(年柱) 계산
 * 연도를 기반으로 60갑자에서 천간과 지지를 구합니다.
 * 기준: 甲子(갑자)년 = 서기 4년 (또는 1984년, 1924년 등)
 */
function calculateYearPillar(year: number): Pillar {
  // 천간: (년도 - 4) % 10 → 甲(0)부터 시작
  const stemIndex = (year - 4) % 10;
  // 지지: (년도 - 4) % 12 → 子(0)부터 시작
  const branchIndex = (year - 4) % 12;
  return createPillar(stemIndex, branchIndex);
}

/**
 * 월주(月柱) 계산
 * 음력 월과 연간(年干)을 기반으로 계산합니다.
 *
 * 월지: 정월(1월)=寅, 2월=卯, ... 12월=丑
 * 월천간: 연간에 따라 시작 천간이 결정됨
 *   甲·己년 → 丙寅월(1월), 乙·庚년 → 戊寅월(1월) ...
 */
function calculateMonthPillar(lunarMonth: number, yearStemIndex: number): Pillar {
  // 월지: 정월(1월)=寅(인덱스2)부터 시작
  const branchIndex = (lunarMonth + 1) % 12; // 1월→2(寅), 2월→3(卯), ...

  // 월천간: 연간에 따른 정월의 천간 시작점
  // 甲·己(0,5)→丙(2), 乙·庚(1,6)→戊(4), 丙·辛(2,7)→庚(6), 丁·壬(3,8)→壬(8), 戊·癸(4,9)→甲(0)
  const monthStemStartMap: Record<number, number> = {
    0: 2, 5: 2,   // 甲, 己
    1: 4, 6: 4,   // 乙, 庚
    2: 6, 7: 6,   // 丙, 辛
    3: 8, 8: 8,   // 丁, 壬
    4: 0, 9: 0,   // 戊, 癸
  };

  const startStem = monthStemStartMap[yearStemIndex] ?? 0;
  const stemIndex = (startStem + (lunarMonth - 1)) % 10;

  return createPillar(stemIndex, branchIndex);
}

/**
 * 일주(日柱) 계산
 * 양력 기준 날짜로부터 60갑자 일진을 계산합니다.
 *
 * 기준일: 2000년 1월 1일 = 庚辰(경진)일 → 천간 6(庚), 지지 4(辰)
 */
function calculateDayPillar(solarYear: number, solarMonth: number, solarDay: number): Pillar {
  // 기준일의 줄리안 일수 계산
  const baseDate = new Date(2000, 0, 1); // 2000-01-01
  const targetDate = new Date(solarYear, solarMonth - 1, solarDay);

  const diffDays = Math.floor(
    (targetDate.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  // 2000-01-01 = 戊午일 (JDN 2451545 기준 검증 완료)
  // 天干: (JDN+49)%10 = 4(戊), 地支: (JDN+49)%12 = 6(午)
  const BASE_STEM = 4;   // 戊
  const BASE_BRANCH = 6; // 午

  const stemIndex = (BASE_STEM + diffDays) % 10;
  const branchIndex = (BASE_BRANCH + diffDays) % 12;

  return createPillar(stemIndex, branchIndex);
}

/**
 * 시주(時柱) 계산
 * 태어난 시간과 일간(日干)을 기반으로 계산합니다.
 */
function calculateTimePillar(hour: number, dayStemIndex: number): Pillar {
  // 시간 → 지지 인덱스
  const branchIndex = HOUR_TO_BRANCH_INDEX[hour];
  if (branchIndex === undefined) {
    throw new Error(`유효하지 않은 시간입니다: ${hour}시`);
  }

  // 일간에 따른 시천간 시작점
  const startStem = DAY_STEM_TO_HOUR_STEM_START[dayStemIndex] ?? 0;
  const stemIndex = (startStem + branchIndex) % 10;

  return createPillar(stemIndex, branchIndex);
}

// ─────────────────────────────────────────────
// 📊 오행 분포 분석
// ─────────────────────────────────────────────

/**
 * 사주 원국의 오행 분포를 계산합니다.
 * 8글자(천간 4개 + 지지 4개)의 오행을 집계합니다.
 */
export function calculateElementBalance(chart: SajuChart): ElementBalance {
  const balance: ElementBalance = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };

  const pillars = [chart.yearPillar, chart.monthPillar, chart.dayPillar, chart.timePillar];

  for (const pillar of pillars) {
    if (pillar) {
      balance[pillar.stemElement]++;
      balance[pillar.branchElement]++;
    }
  }

  return balance;
}

/**
 * 용신(나의 행운 에너지) 계산 (약식)
 * 원국에서 가장 부족한 오행을 찾습니다. 
 * (실제 명리학의 조후/억부 용신은 훨씬 복잡하지만 MVP용 근사치 알고리즘)
 */
export function calculateFavorableElement(balance: ElementBalance, dayMasterElement: FiveElement): FiveElement {
  const entries = Object.entries(balance) as [FiveElement, number][];
  // 1. 아예 없는 오행 찾기 (0개)
  const missingElements = entries.filter(([, count]) => count === 0).map(([el]) => el);
  
  if (missingElements.length > 0) {
    // 없는 오행 중 하나를 선택. (간단히 첫 번째)
    return missingElements[0];
  }

  // 2. 가장 적은 오행 찾기
  const sorted = [...entries].sort((a, b) => a[1] - b[1]);
  return sorted[0][0];
}

/**
 * 대운(현재 10년의 테마) 계산 (약식)
 * 대운은 월주(Month Pillar)를 기준으로 남녀와 연주(Year Pillar)의 음양에 따라 순행/역행합니다.
 * 본 구현에서는 현재 나이와 단순화된 대운수(1)를 바탕으로 현재 대운 기둥을 산출합니다.
 */
export function calculateCurrentDaewun(
  yearPillar: Pillar,
  monthPillar: Pillar,
  gender: Gender,
  currentAge: number
): { pillar: Pillar; ageStart: number; ageEnd: number; description: string } {
  // 연간(Year Stem)의 음양 판단 (갑병무경임: 양 / 을정기신계: 음)
  const yangStems = ["甲", "丙", "戊", "庚", "壬"];
  const isYangYear = yangStems.includes(yearPillar.heavenlyStem);
  
  // 양남음녀(陽男陰女)는 순행(1), 음남양녀(陰男陽女)는 역행(-1)
  const isForward = (isYangYear && gender === "male") || (!isYangYear && gender === "female") ? 1 : -1;
  
  // 대운수는 1~9 사이지만 MVP에서는 단순히 1로 고정하여 1, 11, 21.. 세에 대운이 바뀐다고 가정
  const daewunAge = 1;
  const currentStep = Math.floor((currentAge - daewunAge) / 10) + 1; // 0번째 대운(1~10), 1번째 대운(11~20)...
  const step = Math.max(1, currentStep); // 태어나자마자는 1대운
  
  const ageStart = (step - 1) * 10 + daewunAge;
  const ageEnd = ageStart + 9;

  // 월주의 천간/지지 인덱스 찾기
  const mStemIdx = (HEAVENLY_STEMS as readonly string[]).indexOf(monthPillar.heavenlyStem);
  const mBranchIdx = (EARTHLY_BRANCHES as readonly string[]).indexOf(monthPillar.earthlyBranch);

  // 순행/역행에 따라 스텝만큼 이동
  const dStemIdx = ((mStemIdx + (step * isForward)) % 10 + 10) % 10;
  const dBranchIdx = ((mBranchIdx + (step * isForward)) % 12 + 12) % 12;

  const daewunPillar = createPillar(dStemIdx, dBranchIdx);

  return {
    pillar: daewunPillar,
    ageStart,
    ageEnd,
    description: "10년 단위 운의 흐름"
  };
}

// ─────────────────────────────────────────────
// 🎯 메인 계산 함수
// ─────────────────────────────────────────────

/**
 * 사주 원국(四柱原局) 전체를 계산합니다.
 *
 * @param year - 출생년도
 * @param month - 출생월
 * @param day - 출생일
 * @param hour - 출생시 (0~23, null이면 시주 생략)
 * @param calendarType - 달력 종류 (양력/음력/윤달)
 * @returns SajuChart 객체
 */
export function calculateSajuChart(
  year: number,
  month: number,
  day: number,
  hour: number | null,
  calendarType: CalendarType
): SajuChart {
  // 1) 음양력 변환으로 음력 날짜 및 간지 정보 확보
  const calendar = getCalendarInfo(year, month, day, calendarType);

  // 양력 날짜 확보 (일주 계산용)
  let solarYear: number, solarMonth: number, solarDay: number;
  if (calendarType === "solar") {
    solarYear = year;
    solarMonth = month;
    solarDay = day;
  } else {
    const solarCal = calendar.getSolarCalendar();
    solarYear = solarCal.year;
    solarMonth = solarCal.month;
    solarDay = solarCal.day;
  }

  // 음력 날짜 확보 (연주, 월주 계산용)
  const lunarCal = calendar.getLunarCalendar();

  // 야자시 처리: 23시 이후는 다음 날에 해당
  let adjustedSolarYear = solarYear;
  let adjustedSolarMonth = solarMonth;
  let adjustedSolarDay = solarDay;
  if (hour === 23) {
    const nextDay = new Date(solarYear, solarMonth - 1, solarDay + 1);
    adjustedSolarYear = nextDay.getFullYear();
    adjustedSolarMonth = nextDay.getMonth() + 1;
    adjustedSolarDay = nextDay.getDate();
  }

  // 2) 4기둥 계산
  const yearPillar = calculateYearPillar(lunarCal.year);
  const yearStemIndex = (HEAVENLY_STEMS as readonly string[]).indexOf(yearPillar.heavenlyStem);
  const monthPillar = calculateMonthPillar(lunarCal.month, yearStemIndex);
  const dayPillar = calculateDayPillar(adjustedSolarYear, adjustedSolarMonth, adjustedSolarDay);

  let timePillar: Pillar | null = null;
  if (hour !== null) {
    const dayStemIndex = (HEAVENLY_STEMS as readonly string[]).indexOf(dayPillar.heavenlyStem);
    timePillar = calculateTimePillar(hour, dayStemIndex);
  }

  return {
    yearPillar,
    monthPillar,
    dayPillar,
    timePillar,
  };
}
