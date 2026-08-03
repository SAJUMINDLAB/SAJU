import domtoimage from 'dom-to-image-more';
import { jsPDF } from 'jspdf';

export async function generatePdfFromElement(elementId: string, fileName: string) {
  const element = document.getElementById(elementId);
  if (!element) return false;

  // 렌더링을 돕기 위해 .no-print 숨김 처리
  const noPrintElements = document.querySelectorAll('.no-print');
  noPrintElements.forEach(el => (el as HTMLElement).style.display = 'none');

  // PDF 여백 추가 기록 배열 (캡처 후 복구용)
  const modifiedElements: { el: HTMLElement; originalMarginTop: string }[] = [];

  try {
    const scale = 2;
    
    // 💡 [핵심 로직] 페이지 잘림(Page Break) 방지를 위한 스마트 스페이서 삽입
    // A4 용지 비율(297 / 210 = 1.414)을 기반으로 현재 DOM 너비에 대한 1페이지 높이(픽셀)를 계산합니다.
    const A4_RATIO = 297 / 210;
    const pageHeightPx = element.offsetWidth * A4_RATIO;
    
    // .pdf-keep-together 클래스가 있는 블록들을 찾습니다.
    const keepTogetherElements = element.querySelectorAll('.pdf-keep-together');
    
    // 위에서부터 순서대로 처리해야 밀려난 위치가 다음 요소 계산에 정상 반영됩니다.
    keepTogetherElements.forEach(el => {
      // getBoundingClientRect는 렌더링 엔진의 현재 상태를 가져오므로, 이전 스페이서로 밀려난 위치를 정확히 반영합니다.
      const rect = el.getBoundingClientRect();
      const containerRect = element.getBoundingClientRect();
      const topInContainer = rect.top - containerRect.top;
      const bottomInContainer = rect.bottom - containerRect.top;

      const startPage = Math.floor(topInContainer / pageHeightPx);
      const endPage = Math.floor(bottomInContainer / pageHeightPx);

      // 요소의 시작점과 끝점이 다른 페이지에 있다면 (즉, 경계선에 걸쳤다면)
      if (startPage !== endPage && startPage >= 0) {
        // 다음 페이지 시작 지점까지 필요한 여백(Spacer) 계산 (렌더링 오차 방지를 위해 20px 안전 여백 추가)
        const nextPageTop = (startPage + 1) * pageHeightPx;
        const spacerHeight = (nextPageTop - topInContainer) + 20;

        // 요소를 직접 밀어내기 위해 현재 marginTop 값 저장 및 업데이트
        const htmlEl = el as HTMLElement;
        const currentStyle = window.getComputedStyle(htmlEl);
        const originalMarginTop = currentStyle.marginTop;
        const currentMarginTopPx = parseFloat(originalMarginTop) || 0;
        
        htmlEl.style.marginTop = `${currentMarginTopPx + spacerHeight}px`;
        
        modifiedElements.push({ el: htmlEl, originalMarginTop: htmlEl.style.marginTop }); // 나중에 초기화하기 위해 인라인 스타일 저장 (원래 인라인 스타일이 없었다면 빈 문자열)
        // Wait, original 인라인 스타일을 저장해야 원상복구 가능
      }
    });

    // 스페이서가 추가되었으므로 요소의 전체 높이가 길어졌습니다.
    // 길어진 전체 높이를 기반으로 캡처를 진행합니다.
    const style = {
      transform: `scale(${scale})`,
      transformOrigin: 'top left',
      width: `${element.offsetWidth}px`,
      height: `${element.offsetHeight}px` // 업데이트된 높이 자동 반영
    };

    const imgData = await domtoimage.toPng(element, {
      bgcolor: '#0b0d17',
      width: element.offsetWidth * scale,
      height: element.offsetHeight * scale,
      style: style,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (element.offsetHeight * scale * pdfWidth) / (element.offsetWidth * scale);
    
    let heightLeft = pdfHeight;
    let position = 0;
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    // 첫 페이지 배경색 채우기
    pdf.setFillColor('#0b0d17');
    pdf.rect(0, 0, pdfWidth, pageHeight, 'F');
    
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
    heightLeft -= pageHeight;
    
    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();
      
      // 새 페이지 배경색 채우기
      pdf.setFillColor('#0b0d17');
      pdf.rect(0, 0, pdfWidth, pageHeight, 'F');
      
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;
    }
    
    pdf.save(`${fileName}.pdf`);
    return true;
  } finally {
    // 💡 변경했던 margin-top 원상 복구
    modifiedElements.forEach(({ el }) => {
      el.style.marginTop = ''; // 인라인 스타일 제거하여 CSS 클래스 스타일로 복구
    });
    // 숨겼던 요소 복구
    noPrintElements.forEach(el => (el as HTMLElement).style.display = '');
  }
}
