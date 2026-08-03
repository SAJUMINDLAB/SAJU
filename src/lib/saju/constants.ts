/**
 * 사주 계산에 필요한 상수 테이블
 * 천간, 지지, 오행, 60갑자 등 동양 역학의 기초 데이터를 정의합니다.
 */

import { FiveElement } from "@/types/saju";

// ─────────────────────────────────────────────
// 📌 천간 (天干) - 10개
// ─────────────────────────────────────────────

/** 천간 한자 */
export const HEAVENLY_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;

/** 천간 한글 */
export const HEAVENLY_STEMS_KR = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;

/** 천간별 오행 매핑 (갑을=목, 병정=화, 무기=토, 경신=금, 임계=수) */
export const STEM_ELEMENT_MAP: Record<string, FiveElement> = {
  "甲": "wood", "乙": "wood",
  "丙": "fire", "丁": "fire",
  "戊": "earth", "己": "earth",
  "庚": "metal", "辛": "metal",
  "壬": "water", "癸": "water",
};

// ─────────────────────────────────────────────
// 📌 지지 (地支) - 12개
// ─────────────────────────────────────────────

/** 지지 한자 */
export const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

/** 지지 한글 */
export const EARTHLY_BRANCHES_KR = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;

/** 지지별 오행 매핑 */
export const BRANCH_ELEMENT_MAP: Record<string, FiveElement> = {
  "寅": "wood", "卯": "wood",     // 인묘 = 목
  "巳": "fire", "午": "fire",     // 사오 = 화
  "辰": "earth", "丑": "earth",   // 진축 = 토
  "戌": "earth", "未": "earth",   // 술미 = 토
  "申": "metal", "酉": "metal",   // 신유 = 금
  "亥": "water", "子": "water",   // 해자 = 수
};

// ─────────────────────────────────────────────
// 📌 오행(五行) 관련
// ─────────────────────────────────────────────

/** 오행 한글명 */
export const ELEMENT_KOREAN: Record<FiveElement, string> = {
  wood: "목(木)",
  fire: "화(火)",
  earth: "토(土)",
  metal: "금(金)",
  water: "수(水)",
};

/** 오행 대표 색상 (UI Tailwind 클래스용) */
export const ELEMENT_COLORS: Record<FiveElement, { bg: string; text: string; border: string; gradient: string }> = {
  wood:  { bg: "bg-emerald-500/20", text: "text-emerald-400", border: "border-emerald-500/40", gradient: "from-emerald-500 to-green-600" },
  fire:  { bg: "bg-red-500/20",     text: "text-red-400",     border: "border-red-500/40",     gradient: "from-red-500 to-orange-600" },
  earth: { bg: "bg-amber-500/20",   text: "text-amber-400",   border: "border-amber-500/40",   gradient: "from-amber-500 to-yellow-600" },
  metal: { bg: "bg-slate-300/20",   text: "text-slate-300",   border: "border-slate-400/40",   gradient: "from-slate-300 to-gray-400" },
  water: { bg: "bg-blue-500/20",    text: "text-blue-400",    border: "border-blue-500/40",    gradient: "from-blue-500 to-cyan-600" },
};

// ─────────────────────────────────────────────
// 📌 시주 계산용 매핑
// ─────────────────────────────────────────────

/**
 * 시간 → 지지 매핑 (2시간 단위)
 * 23~01시=子, 01~03시=丑, ... 21~23시=亥
 */
export const HOUR_TO_BRANCH_INDEX: Record<number, number> = {
  23: 0, 0: 0,    // 子시
  1: 1, 2: 1,     // 丑시
  3: 2, 4: 2,     // 寅시
  5: 3, 6: 3,     // 卯시
  7: 4, 8: 4,     // 辰시
  9: 5, 10: 5,    // 巳시
  11: 6, 12: 6,   // 午시
  13: 7, 14: 7,   // 未시
  15: 8, 16: 8,   // 申시
  17: 9, 18: 9,   // 酉시
  19: 10, 20: 10, // 戌시
  21: 11, 22: 11, // 亥시
};

/**
 * 일간(日干)에 따른 시천간(時天干) 시작 인덱스
 * 甲己일 → 甲(0), 乙庚일 → 丙(2), 丙辛일 → 戊(4), 丁壬일 → 庚(6), 戊癸일 → 壬(8)
 */
export const DAY_STEM_TO_HOUR_STEM_START: Record<number, number> = {
  0: 0, 5: 0,   // 甲, 己
  1: 2, 6: 2,   // 乙, 庚
  2: 4, 7: 4,   // 丙, 辛
  3: 6, 8: 6,   // 丁, 壬
  4: 8, 9: 8,   // 戊, 癸
};
