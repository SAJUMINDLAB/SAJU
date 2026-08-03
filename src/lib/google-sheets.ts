import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import type { SajuInput } from '@/types/saju';

export async function appendCustomerToSheet(
  orderId: string,
  amount: number,
  sajuInput: SajuInput
) {
  try {
    const spreadsheetId = process.env.SPREADSHEET_ID;
    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;

    if (!spreadsheetId || !clientEmail || !privateKey) {
      console.log('구글 시트 연동 키가 없어 DB 저장을 건너뜁니다.');
      return;
    }

    // Initialize auth - see https://theoephraim.github.io/node-google-spreadsheet/#/guides/authentication
    const serviceAccountAuth = new JWT({
      email: clientEmail,
      key: privateKey.replace(/\\n/g, '\n'), // 환경변수에서 \n 이 이스케이프 된 것을 실제 줄바꿈으로 변환
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const doc = new GoogleSpreadsheet(spreadsheetId, serviceAccountAuth);
    
    // 시트 메타데이터 로드
    await doc.loadInfo(); 
    
    // 첫 번째 시트 사용 (인덱스 0)
    const sheet = doc.sheetsByIndex[0]; 

    const now = new Date();
    
    // 한국 시간대(Asia/Seoul) 기준으로 날짜/시간 파싱
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).formatToParts(now);

    const timeMap = parts.reduce((acc, part) => {
      acc[part.type] = part.value;
      return acc;
    }, {} as Record<string, string>);

    // 요구사항: 2026-7-30 및 23:05:25 (24시간제)
    const dateStr = `${timeMap.year}-${timeMap.month}-${timeMap.day}`;
    // en-US 24시간제 format은 24:xx 로 넘어갈 수 있으므로 방어 로직 (00시 처리)
    const hour = timeMap.hour === '24' ? '00' : timeMap.hour;
    const timeStr = `${hour}:${timeMap.minute}:${timeMap.second}`;

    const relationshipStatusMap: Record<string, string> = {
      single: '싱글',
      couple: '커플',
      unmarried: '미혼',
      married: '기혼',
    };

    // 새로운 행 추가
    await sheet.addRow({
      '주문번호': orderId,
      '이름': sajuInput.name,
      '성별': sajuInput.gender === 'male' ? '남성' : '여성',
      '양음력': sajuInput.calendarType === 'solar' ? '양력' : sajuInput.calendarType === 'lunar' ? '음력' : '윤달',
      '생년월일': sajuInput.birthDate,
      '태어난시간': sajuInput.birthHour !== null 
        ? `${String(sajuInput.birthHour).padStart(2, '0')}:00 ~ ${String(sajuInput.birthHour).padStart(2, '0')}:59` 
        : '모름',
      '연락처': sajuInput.phone,
      '이메일': sajuInput.email,
      '현재상태': relationshipStatusMap[sajuInput.relationshipStatus] || sajuInput.relationshipStatus,
      '결제금액': amount,
      '결제일자': dateStr,
      '결제시간': timeStr,
    });

    console.log('[DB 저장 성공] 구글 시트에 행이 추가되었습니다.');
  } catch (error) {
    console.error('[DB 저장 에러] 구글 시트 연동 중 오류 발생:', error);
    // DB 에러가 결제 성공을 방해하지 않도록 에러를 던지지 않음
  }
}
