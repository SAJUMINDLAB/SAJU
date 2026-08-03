import domtoimage from 'dom-to-image-more';

/**
 * DOM 요소를 PNG 이미지로 캡처하여 다운로드합니다.
 * PDF와 달리 페이지 분할이 없으므로 내용이 잘리는 문제가 완전히 사라집니다.
 */
export async function saveAsImage(elementId: string, fileName: string) {
  const element = document.getElementById(elementId);
  if (!element) return false;

  // .no-print 요소 숨김 (다운로드 버튼 등)
  const noPrintElements = document.querySelectorAll('.no-print');
  noPrintElements.forEach(el => (el as HTMLElement).style.display = 'none');

  try {
    // 고해상도 캡처를 위한 스케일 (2배 = Retina 품질)
    const scale = 2;

    const style = {
      transform: 'scale(' + scale + ')',
      transformOrigin: 'top left',
      width: element.offsetWidth + 'px',
      height: element.offsetHeight + 'px'
    };

    // DOM 전체를 하나의 거대한 PNG 이미지로 캡처
    const dataUrl = await domtoimage.toPng(element, {
      bgcolor: '#0b0d17',
      width: element.offsetWidth * scale,
      height: element.offsetHeight * scale,
      style: style,
    });

    // 브라우저의 다운로드 기능을 이용하여 PNG 파일 저장
    const link = document.createElement('a');
    link.download = fileName + '.png';
    link.href = dataUrl;
    link.click();

    return true;
  } finally {
    // 숨겼던 요소 복구
    noPrintElements.forEach(el => (el as HTMLElement).style.display = '');
  }
}
