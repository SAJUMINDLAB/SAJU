"use client";

/**
 * 사주 입력 폼 컴포넌트
 *
 * 6개 필수 항목을 세련된 카드 UI로 제공합니다.
 * - 이름, 성별, 생년월일(양력/음력), 태어난 시간, 현재 상태, 연락처
 * - 실시간 유효성 검증 + 로딩 상태 관리
 */

import React, { useState, useCallback } from "react";
import {
  User,
  Calendar,
  Clock,
  Heart,
  Phone,
  Sparkles,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type {
  SajuInput,
  Gender,
  CalendarType,
  RelationshipStatus,
} from "@/types/saju";

interface SajuFormProps {
  onSubmit: (data: SajuInput) => Promise<void>;
  isLoading: boolean;
}

// ── 시간 선택 옵션 ──
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: i,
  label: `${String(i).padStart(2, "0")}:00 ~ ${String(i).padStart(2, "0")}:59`,
}));

export default function SajuForm({ onSubmit, isLoading }: SajuFormProps) {
  // ── 폼 상태 ──
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [calendarType, setCalendarType] = useState<CalendarType>("solar");
  const [birthDate, setBirthDate] = useState("");
  const [birthHour, setBirthHour] = useState<number | null>(null);
  const [unknownTime, setUnknownTime] = useState(false);
  const [relationshipStatus, setRelationshipStatus] = useState<RelationshipStatus | "">("");
  const [phone, setPhone] = useState("");
  
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── 전화번호 자동 포맷 ──
  const formatPhoneNumber = useCallback((value: string) => {
    const numbers = value.replace(/[^\d]/g, "");
    if (numbers.length <= 3) return numbers;
    if (numbers.length <= 7) return `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
  }, []);

  // ── 폼 제출 처리 ──
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 클라이언트 사이드 유효성 검증
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = "이름을 입력해 주세요.";
    if (!gender) newErrors.gender = "성별을 선택해 주세요.";
    if (!birthDate) newErrors.birthDate = "생년월일을 입력해 주세요.";
    if (!relationshipStatus) newErrors.relationshipStatus = "현재 상태를 선택해 주세요.";
    if (!phone || phone.replace(/-/g, "").length < 10) {
      newErrors.phone = "올바른 휴대폰 번호를 입력해 주세요.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    await onSubmit({
      name: name.trim(),
      gender: gender as Gender,
      calendarType,
      birthDate,
      birthHour: unknownTime ? null : birthHour,
      relationshipStatus: relationshipStatus as RelationshipStatus,
      phone,
      email: "",
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* ── 이름 ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-white/70">
          <User size={16} className="text-violet-400" />
          이름
        </label>
        <input
          type="text"
          className="input-field"
          placeholder="이름을 입력해 주세요"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
          }}
          maxLength={20}
        />
        {errors.name && <ErrorMessage message={errors.name} />}
      </div>

      {/* ── 성별 ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Sparkles size={16} className="text-violet-400" />
          성별
        </label>
        <div className="flex gap-3">
          {(
            [
              { value: "male", label: "남성 ♂" },
              { value: "female", label: "여성 ♀" },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              className={`select-chip flex-1 py-3 ${gender === option.value ? "active" : ""}`}
              onClick={() => {
                setGender(option.value);
                if (errors.gender) setErrors((prev) => ({ ...prev, gender: "" }));
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        {errors.gender && <ErrorMessage message={errors.gender} />}
      </div>

      {/* ── 생년월일 (달력 종류 + 날짜) ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Calendar size={16} className="text-violet-400" />
          생년월일
        </label>
        {/* 달력 종류 선택 */}
        <div className="flex gap-2 mb-3">
          {(
            [
              { value: "solar", label: "양력" },
              { value: "lunar", label: "음력" },
              { value: "lunar_leap", label: "윤달" },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              className={`select-chip flex-1 text-xs py-2 ${calendarType === option.value ? "active" : ""}`}
              onClick={() => setCalendarType(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        {/* 날짜 입력 */}
        <input
          type="date"
          className="input-field"
          value={birthDate}
          onChange={(e) => {
            setBirthDate(e.target.value);
            if (errors.birthDate) setErrors((prev) => ({ ...prev, birthDate: "" }));
          }}
          min="1900-01-01"
          max="2050-12-31"
        />
        {errors.birthDate && <ErrorMessage message={errors.birthDate} />}
      </div>

      {/* ── 태어난 시간 ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Clock size={16} className="text-violet-400" />
          태어난 시간
        </label>
        {/* 모름 체크박스 */}
        <label className="flex items-center gap-2 cursor-pointer text-sm text-white/50 hover:text-white/70 transition-colors mb-2">
          <input
            type="checkbox"
            checked={unknownTime}
            onChange={(e) => {
              setUnknownTime(e.target.checked);
              if (e.target.checked) setBirthHour(null);
            }}
            className="w-4 h-4 rounded border-white/20 bg-white/5 accent-violet-500"
          />
          태어난 시간을 모르겠어요
        </label>
        {!unknownTime && (
          <select
            className="input-field"
            value={birthHour ?? ""}
            onChange={(e) => setBirthHour(e.target.value === "" ? null : Number(e.target.value))}
          >
            <option value="">시간을 선택해 주세요</option>
            {HOUR_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* ── 현재 상태 ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Heart size={16} className="text-violet-400" />
          현재 상태
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "single", label: "싱글" },
              { value: "couple", label: "커플" },
              { value: "unmarried", label: "미혼" },
              { value: "married", label: "기혼" },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              className={`select-chip py-2.5 ${relationshipStatus === option.value ? "active" : ""}`}
              onClick={() => {
                setRelationshipStatus(option.value);
                if (errors.relationshipStatus)
                  setErrors((prev) => ({ ...prev, relationshipStatus: "" }));
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        {errors.relationshipStatus && <ErrorMessage message={errors.relationshipStatus} />}
      </div>

      {/* ── 연락처 ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Phone size={16} className="text-violet-400" />
          <span className="text-violet-300 font-bold">[필수]</span> 연락처
        </label>
        <input
          type="tel"
          className="input-field"
          placeholder="010-1234-5678"
          value={phone}
          onChange={(e) => {
            const formatted = formatPhoneNumber(e.target.value);
            setPhone(formatted);
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
          }}
          maxLength={13}
        />
        <p className="text-xs text-white/40 mt-1 leading-relaxed">
          🎁 분석 완료 알림 및 무료 사주 결과를 카카오톡으로 편하게 보내드리기 위해 필요합니다.
        </p>
        {errors.phone && <ErrorMessage message={errors.phone} />}
      </div>

      {/* ── 제출 버튼 ── */}
      <button
        type="submit"
        disabled={isLoading}
        className="btn-primary w-full flex items-center justify-center gap-2 mt-8"
      >
        {isLoading ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            분석 중...
          </>
        ) : (
          <>
            <Sparkles size={20} />
            사주 분석하기
          </>
        )}
      </button>
    </form>
  );
}

// ── 에러 메시지 컴포넌트 ──
function ErrorMessage({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-1 text-xs text-red-400 mt-1">
      <AlertCircle size={12} />
      {message}
    </p>
  );
}
