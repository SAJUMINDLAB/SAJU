import { NextRequest, NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import SajuReportPdf from '@/lib/pdf/SajuReportPdf';
import type { SajuResult, SajuAIReport } from '@/types/saju';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { result, aiReport, userName } = body as {
      result: SajuResult;
      aiReport: SajuAIReport;
      userName: string;
    };

    if (!result || !aiReport || !userName) {
      return NextResponse.json(
        { error: 'Missing required fields (result, aiReport, userName)' },
        { status: 400 }
      );
    }

    // Generate PDF buffer
    const pdfBuffer = await renderToBuffer(
      <SajuReportPdf result={result} aiReport={aiReport} userName={userName} />
    );

    // Buffer → Uint8Array 변환 (NextResponse 타입 호환)
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="saju_report_${encodeURIComponent(userName)}.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF Generation Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF' },
      { status: 500 }
    );
  }
}
