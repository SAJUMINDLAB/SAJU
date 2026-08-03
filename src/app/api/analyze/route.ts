import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { SajuResult, SajuInput, SajuAIReport, SajuApiError } from "@/types/saju";

// API 키가 없으면 에러가 나지 않도록 조건부 인스턴스 생성
const getOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "sk-..." || apiKey === "") {
    return null;
  }
  return new OpenAI({ apiKey });
};

interface AnalyzeRequest {
  sajuResult: SajuResult;
  userInput: SajuInput;
}

export async function POST(request: NextRequest) {
  try {
    const body: AnalyzeRequest = await request.json();
    const { sajuResult, userInput } = body;

    // [null 방어] 모든 사용자 입력값에 기본값(fallback) 적용
    const safeGender = userInput?.gender === "male" ? "남성" : "여성";
    const safeRelation =
      userInput?.relationshipStatus === "single" ? "싱글" :
      userInput?.relationshipStatus === "couple" ? "커플" :
      userInput?.relationshipStatus === "unmarried" ? "미혼" : "기혼";
    const safeConcern = userInput?.concern || "선택 안 함";
    const safeStressRelief = userInput?.stressRelief || "선택 안 함";
    const safeEnergyLevel = userInput?.energyLevel || "선택 안 함";
    const safeMbti = (userInput?.mbti && userInput.mbti !== "모름") ? userInput.mbti : "알 수 없음";
    const safeName = userInput?.name || "내담자";
    const safeDayPillar = sajuResult?.dayPillarLabel || "알 수 없음";
    const safeDominant = sajuResult?.dominantElement || "알 수 없음";
    const safeBalance = sajuResult?.elementBalance || { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };

    // 문자열 연결(+) 방식으로 구성하여 인코딩 안정성 확보
    const userContext = [
      "내담자 정보:",
      "- 성별: " + safeGender,
      "- 관계 상태: " + safeRelation,
      "- 현재 가장 큰 고민: " + safeConcern,
      "- 평소 스트레스 대처 방안: " + safeStressRelief,
      "- 최근의 심리적 에너지 상태: " + safeEnergyLevel,
      "- MBTI 성격 유형: " + safeMbti,
      "",
      "사주 원국 정보:",
      "- 일주 (본질): " + safeDayPillar,
      "- 메인 오행: " + safeDominant,
      "- 전체 오행 분포: 목(" + safeBalance.wood + "), 화(" + safeBalance.fire + "), 토(" + safeBalance.earth + "), 금(" + safeBalance.metal + "), 수(" + safeBalance.water + ")",
    ].join("\n");

    // [null 방어] 반환값이 절대 null이 되지 않도록 명시적 string 반환
    const getSystemPrompt = (topic: string, instruction: string): string => {
      const safeTopic = topic || "분석";
      const safeInstruction = instruction || "";
      return [
        "역할: 당신은 사주 명리학과 현대 심리학(정신분석, MBTI 등)의 최고 권위자입니다.",
        "주제: [" + safeTopic + "] 에 대해서만 극도로 깊이 있게 분석하십시오.",
        "",
        "필수 규칙:",
        "1. 분량: 반드시 A4 용지 2장 반 이상 (최소 2,000자 ~ 3,000자) 분량으로 작성하세요. 짧은 요약은 절대 금지합니다.",
        "2. 구조: 반드시 3개의 소제목(Sub-heading)으로 나누어 작성하고, 각 소제목마다 최소 3~5개의 아주 긴 문단(500자~800자 이상)을 배치하세요.",
        "3. 전문성: 사주 명리학 전문 용어와 심리학 전문 용어를 섞어 논리적이고 학술적인 에세이처럼 서술하세요.",
        "4. 반복 금지: 같은 내용을 빙빙 돌려 말하지 말고, 끊임없이 새로운 관점과 날카로운 해석을 추가하세요.",
        "5. 호칭 규칙 (이름 언급 금지): 리포트 본문 내에 고객의 이름('" + safeName + "')을 단 한 번도 넣지 마세요. 이름이 반복되면 몰입이 깨집니다. 굳이 이름을 부르지 않아도 자연스럽게 주어를 생략하고 바로 해설과 분석으로 넘어가는 문체를 구사하세요. 또한 그는, 그녀는, 그의, 그가 같은 3인칭 대명사도 절대 사용하지 마세요.",
        "6. [어조 강제]: 절대 반말(해라체, 해체 등)을 사용하지 마십시오. 모든 문장은 전문가가 고객에게 정중하게 설명하듯 해요체 또는 하십시오체(~습니다, ~해요, ~입니다) 등 완벽한 존댓말로만 작성해야 합니다.",
        "7. [마크다운 및 시각적 강조]: 본문 내에 AI, 인공지능, 언어모델 같은 단어를 절대 사용하지 마세요. 대신, **글의 시각적 퀄리티를 높이기 위해 마크다운(Markdown) 문법을 적극적으로 활용**하세요.",
        "   - 각 분석의 맨 첫 줄은 반드시 1줄짜리 감성적인 핵심 요약을 인용구(`>`)로 작성하세요. (예: `> 당신은 조용히 타오르는 모닥불처럼, 따뜻하지만 섣불리 다가갈 수 없는 카리스마를 지녔습니다.`)",
        "   - **[절대 규칙] 형광펜 강조**: 작성하는 글 전체에서 장점이나 긍정적인 평가, 핵심이 되는 문장 3~5개는 무조건 **반드시 양쪽에 별표 2개를 붙여 마크다운 볼드체(`**강조할 내용**`)로 작성**하세요. 이 볼드체 처리가 누락되면 시스템 오류가 발생하므로 어떠한 항목(1~6번)을 작성하든 예외 없이 무조건 볼드체 문장이 포함되어야 합니다.",
        "   - 소제목은 `### 소제목` 형태로 작성하여 계층 구조를 명확히 하세요.",
        "8. 출력 형식: JSON 포맷팅 없이 마크다운 문법이 적용된 순수 문자열만 반환하세요.",
        "",
        safeInstruction,
      ].join("\n");
    };

    const topics = [
      {
        key: "core_trait",
        title: "1. 핵심 기질 분석",
        instruction: "사주 원국의 일주와 십성 구조, 그리고 MBTI를 결합하여 타고난 기질과 무의식적 욕망을 심층 분석하세요.\n### [명리학적 사주 원국 해부]\n### [심리학적 무의식 및 MBTI 연계 분석]\n### [종합적 자아 탐구 및 심층 해설]"
      },
      {
        key: "career_aptitude",
        title: "2. 직업 및 진로적성 (사회적 자아)",
        instruction: "사주의 격국, 용신, 오행의 흐름과 현재 고민을 연결하여 강점을 발휘할 커리어 방향성을 상세 제시하세요.\n### [사주 격국과 오행을 통한 적성 분석]\n### [MBTI와 성향에 따른 사회적 페르소나]\n### [현재 고민 타파를 위한 구체적 커리어 전략]"
      },
      {
        key: "relationship_attachment",
        title: "3. 연애 및 애착유형 (관계심리)",
        instruction: "사주 내의 재성/관성/비겁의 구조와 현대 심리학의 애착 이론을 결합하여 관계 갈등 패턴과 조언을 서술하세요.\n### [명리학적 대인관계 및 이성운 분석]\n### [현대 심리학적 애착 이론 적용]\n### [갈등 해결과 건강한 관계 맺기를 위한 조언]"
      },
      {
        key: "stress_defense",
        title: "4. 스트레스와 무의식적 방어기제",
        instruction: "내담자의 스트레스 대처 방안과 사주적 취약점을 분석하고 방어기제를 인용하여 건강한 해소법을 제안하세요.\n### [사주 구조상 취약점과 스트레스 요인]\n### [정신분석학적 방어기제 메커니즘 분석]\n### [무의식을 정화하는 실천적 치유 방안]"
      },
      {
        key: "energy_flow",
        title: "5. 시기별 에너지 흐름 (대운과 세운)",
        instruction: "사주의 대운/세운 흐름과 심리적 에너지 상태를 연결하여, 과거-현재-미래의 심리적 주기를 분석하세요.\n### [과거부터 이어져 온 대운의 흐름 분석]\n### [현재 세운과 심리적 에너지 상태 진단]\n### [다가올 미래를 위한 심리적 준비와 운의 활용법]"
      },
      {
        key: "solution",
        title: "6. 성장을 위한 처방전 (솔루션)",
        instruction: "앞선 모든 분석을 종합하여, 현재 내담자가 직면한 가장 큰 고민을 타파하기 위한 심리/운명론적 마스터 플랜을 제시하세요.\n### [현재 직면한 가장 큰 고민에 대한 명리 심리학적 진단]\n### [내면의 그림자 수용과 한계 돌파 전략]\n### [궁극적 자아 실현을 위한 마스터 플랜]"
      }
    ];

    const openai = getOpenAIClient();

    if (!openai) {
      console.log("[AI 분석] OpenAI API 키가 없어서 Mock 데이터를 반환합니다.");
      return getMockReport(safeName, userInput);
    }

    // [Rate Limit 방지] 호출 사이 쿨다운 유틸
    const cooldown = (ms: number) => new Promise(res => setTimeout(res, ms));

    // API 호출 + 재시도 래퍼 (최대 3회, 지수 백오프)
    const fetchWithRetry = async (topic: typeof topics[0], retries = 3): Promise<{ key: string; content: string }> => {
      for (let i = 0; i < retries; i++) {
        try {
          const systemContent = getSystemPrompt(topic.title, topic.instruction);
          const userContent = userContext + "\n\n위 정보를 바탕으로 해당 주제에 대한 분석을 2,000자 이상 작성해 주세요.";

          // null/undefined 최종 방어벽
          if (!systemContent || !userContent) {
            console.error("[AI 분석] content가 null - topic: " + topic.key);
            return { key: topic.key, content: "[" + topic.title + "] 프롬프트 생성 오류" };
          }

          console.log("[AI 분석] " + topic.title + " 호출 시작 (시도 " + (i + 1) + "/" + retries + ")");

          const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
              { role: "system", content: systemContent },
              { role: "user", content: userContent }
            ],
            temperature: 0.8,
            max_tokens: 3000,
          });

          const result = completion.choices[0]?.message.content;
          console.log("[AI 분석] " + topic.title + " 완료 (" + (result?.length || 0) + "자)");

          return {
            key: topic.key,
            content: result || ("[" + topic.title + "] 생성 실패")
          };
        } catch (err: any) {
          console.error("Error generating topic " + topic.key + " (Attempt " + (i + 1) + "):", err);
          if (i === retries - 1) {
            return { key: topic.key, content: "[" + topic.title + "] 분석 중 서버 통신 지연이 발생했습니다. (API 오류)" };
          }
          // [지수 백오프] 재시도할수록 대기 시간 증가 (3초 -> 6초 -> 12초)
          const backoffMs = 3000 * Math.pow(2, i);
          console.log("[AI 분석] " + topic.key + " 재시도 대기 " + (backoffMs / 1000) + "초...");
          await cooldown(backoffMs);
        }
      }
      return { key: topic.key, content: "[" + topic.title + "] API 오류 발생" };
    };

    // [Rate Limit 방지] 6개 토픽을 1개씩 순차 호출 + 호출 사이 3초 쿨다운
    const COOLDOWN_MS = 3000;
    const results: { key: string; content: string }[] = [];

    for (let i = 0; i < topics.length; i++) {
      const result = await fetchWithRetry(topics[i]);
      results.push(result);

      // 마지막 토픽이 아니면 쿨다운 대기
      if (i < topics.length - 1) {
        console.log("[AI 분석] 쿨다운 " + (COOLDOWN_MS / 1000) + "초 대기 중... (" + (i + 1) + "/" + topics.length + " 완료)");
        await cooldown(COOLDOWN_MS);
      }
    }

    // 결과를 JSON 구조로 병합
    const finalReport: Record<string, string> = {};
    results.forEach(res => {
      finalReport[res.key] = res.content;
    });

    if (!finalReport.core_trait || !finalReport.solution) {
      throw new Error("API 응답 조립 실패");
    }

    return NextResponse.json(finalReport);
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return NextResponse.json(
      { success: false, error: "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// Mock 데이터 생성 유틸 함수
async function getMockReport(userName: string, userInput: SajuInput) {
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const safeName = userName || "내담자";

  const mockReport: SajuAIReport = {
    core_trait: "[가짜 데이터] " + safeName + "님의 핵심 기질입니다. 타고난 내면의 욕망...",
    career_aptitude: "[가짜 데이터] 직업 및 진로적성입니다. " + safeName + "님의 강점 발휘 방향...",
    relationship_attachment: "[가짜 데이터] 연애 및 애착유형입니다. 대인관계 패턴...",
    stress_defense: "[가짜 데이터] 스트레스 방어기제입니다. 건강한 해소법...",
    energy_flow: "[가짜 데이터] 시기별 에너지 흐름입니다. 현재 대운과 세운...",
    solution: "[가짜 데이터] 성장을 위한 처방전입니다. 최종 조언..."
  };

  return NextResponse.json(mockReport);
}
