import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userName, userInput, sajuResult, aiReport } = body;

    if (!userName || !userInput || !sajuResult || !aiReport) {
      return NextResponse.json(
        { success: false, error: "필수 데이터가 누락되었습니다." },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    const { data, error } = await supabase
      .from('saju_results')
      .insert([
        {
          user_name: userName,
          user_input: userInput,
          saju_result: sajuResult,
          ai_report: aiReport
        }
      ])
      .select('id')
      .single();

    if (error) {
      console.error("Supabase 저장 오류:", error);
      throw error;
    }

    return NextResponse.json({ success: true, id: data.id });
  } catch (error) {
    console.error("Save Result API Error:", error);
    return NextResponse.json(
      { success: false, error: "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
