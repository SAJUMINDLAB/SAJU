import React from 'react';
import path from 'path';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';
import type { SajuResult, SajuAIReport } from '@/types/saju';

// 폰트 등록
Font.register({
  family: 'Pretendard',
  fonts: [
    { src: path.join(process.cwd(), 'public/fonts/Pretendard-Regular.otf'), fontWeight: 'normal' },
    { src: path.join(process.cwd(), 'public/fonts/Pretendard-Bold.otf'), fontWeight: 'bold' },
  ],
});

// 한자(천간/지지) 출력을 위한 폰트 등록
Font.register({
  family: 'NanumGothic',
  src: path.join(process.cwd(), 'public/fonts/NanumGothic-Regular.ttf'),
});

interface SajuReportPdfProps {
  result: SajuResult;
  aiReport: SajuAIReport;
  userName: string;
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#0f0a1e', // 진한 네이비 배경
    color: '#ffffff',
    fontFamily: 'Pretendard',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: '#3a2b5e',
    paddingBottom: 15,
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#d8b4fe', // 연보라색 포인트
  },
  subtitle: {
    fontSize: 12,
    color: '#9ca3af',
  },
  section: {
    marginBottom: 25,
    padding: 20,
    backgroundColor: '#1a1035',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2d1b54',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#e9d5ff',
  },
  // 사주 원국
  pillarsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  pillar: {
    alignItems: 'center',
    width: '20%',
  },
  pillarLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 8,
  },
  charBox: {
    width: 40,
    height: 40,
    backgroundColor: '#2d1b54',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
    marginBottom: 5,
  },
  charText: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'NanumGothic',
  },
  // 오행
  elementContainer: {
    flexDirection: 'column',
    marginTop: 10,
  },
  elementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  elementLabel: {
    width: 60,
    fontSize: 12,
  },
  barTrack: {
    flex: 1,
    height: 12,
    backgroundColor: '#2d1b54',
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 10,
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  elementCount: {
    width: 20,
    fontSize: 12,
    textAlign: 'right',
  },
  // AI 리포트 및 기본 분석
  cardBox: {
    backgroundColor: '#1a142c', // 유리 질감 느낌을 내기 위한 약간 밝은 박스
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#3a2b5e',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#c084fc',
    marginBottom: 10,
  },
  cardContent: {
    fontSize: 11,
    lineHeight: 1.7,
    color: '#e5e7eb',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
  },
  footerText: {
    fontSize: 9,
    color: '#6b7280',
    marginBottom: 4,
  },
});

const getElementColor = (elementName: string) => {
  switch (elementName) {
    case 'wood': return '#22c55e'; // 목
    case 'fire': return '#ef4444'; // 화
    case 'earth': return '#eab308'; // 토
    case 'metal': return '#9ca3af'; // 금
    case 'water': return '#3b82f6'; // 수
    default: return '#ffffff';
  }
};

const getElementLabel = (elementName: string) => {
  switch (elementName) {
    case 'wood': return '목';
    case 'fire': return '화';
    case 'earth': return '토';
    case 'metal': return '금';
    case 'water': return '수';
    default: return elementName;
  }
};

export default function SajuReportPdf({ result, aiReport, userName }: SajuReportPdfProps) {
  const currentDate = new Date().toLocaleDateString('ko-KR');

  const maxElementCount = Math.max(
    result.elementBalance.wood,
    result.elementBalance.fire,
    result.elementBalance.earth,
    result.elementBalance.metal,
    result.elementBalance.water
  ) || 1;

  const elements = [
    { key: 'wood', count: result.elementBalance.wood },
    { key: 'fire', count: result.elementBalance.fire },
    { key: 'earth', count: result.elementBalance.earth },
    { key: 'metal', count: result.elementBalance.metal },
    { key: 'water', count: result.elementBalance.water },
  ];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>사주심리 분석 리포트</Text>
          <Text style={styles.subtitle}>{userName} 님 | 발행일: {currentDate}</Text>
        </View>

        {/* 섹션 1: 사주 원국 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>사주 원국</Text>

          {/* 일주 뱃지 */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
            <View style={{ backgroundColor: getElementColor(result.dayMasterElement), paddingVertical: 8, paddingHorizontal: 18, borderRadius: 20 }}>
              <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: 'bold' }}>{result.dayPillarLabel}</Text>
            </View>
            <Text style={{ marginLeft: 12, fontSize: 12, color: '#475569' }}>
              주 오행: {getElementLabel(result.dominantElement)}
            </Text>
          </View>
          
          <View style={styles.pillarsContainer}>
            {/* 시주 */}
            <View style={styles.pillar}>
              <Text style={styles.pillarLabel}>시주</Text>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.timePillar?.heavenlyStem ?? "?"}</Text>
              </View>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.timePillar?.earthlyBranch ?? "?"}</Text>
              </View>
            </View>
            
            {/* 일주 */}
            <View style={styles.pillar}>
              <Text style={styles.pillarLabel}>일주</Text>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.dayPillar.heavenlyStem}</Text>
              </View>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.dayPillar.earthlyBranch}</Text>
              </View>
            </View>
            
            {/* 월주 */}
            <View style={styles.pillar}>
              <Text style={styles.pillarLabel}>월주</Text>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.monthPillar.heavenlyStem}</Text>
              </View>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.monthPillar.earthlyBranch}</Text>
              </View>
            </View>
            
            {/* 년주 */}
            <View style={styles.pillar}>
              <Text style={styles.pillarLabel}>년주</Text>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.yearPillar.heavenlyStem}</Text>
              </View>
              <View style={styles.charBox}>
                <Text style={styles.charText}>{result.chart.yearPillar.earthlyBranch}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 섹션 2: 오행 분포 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>오행 분포</Text>
          <View style={styles.elementContainer}>
            {elements.map((el) => {
              const widthPercentage = Math.min((el.count / (maxElementCount > 4 ? maxElementCount : 4)) * 100, 100);
              return (
                <View key={el.key} style={styles.elementRow}>
                  <Text style={styles.elementLabel}>{getElementLabel(el.key)}</Text>
                  <View style={styles.barTrack}>
                    <View 
                      style={[
                        styles.barFill, 
                        { width: `${widthPercentage}%`, backgroundColor: getElementColor(el.key) }
                      ]} 
                    />
                  </View>
                  <Text style={styles.elementCount}>{el.count}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* 섹션 2.5: 기본 사주 분석 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>기본 사주 분석</Text>
          
          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#fcd34d' }}>기본 성격 분석</Text>
            <Text style={styles.cardContent}>{result.personalityAnalysis}</Text>
          </View>
          
          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#f472b6' }}>관계 및 연애 조언</Text>
            <Text style={styles.cardContent}>{result.relationshipAnalysis}</Text>
          </View>
          
          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#34d399' }}>오행 균형 분석</Text>
            <Text style={styles.cardContent}>{result.overallAdvice}</Text>
          </View>
        </View>

        {/* 섹션 3: AI 심층 분석 리포트 */}
        <View break style={styles.section}>
          <Text style={styles.sectionTitle}>심층 사주 심리 분석 리포트</Text>
          
          <View style={styles.cardBox}>
            <Text style={styles.cardTitle}>1. 핵심 기질</Text>
            <Text style={styles.cardContent}>{aiReport.core_trait}</Text>
          </View>
          
          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#93c5fd' }}>2. 직업 및 진로적성 (사회적 자아)</Text>
            <Text style={styles.cardContent}>{aiReport.career_aptitude}</Text>
          </View>
          
          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#f472b6' }}>3. 연애 및 애착유형 (관계심리)</Text>
            <Text style={styles.cardContent}>{aiReport.relationship_attachment}</Text>
          </View>

          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#34d399' }}>4. 스트레스와 무의식적 방어기제</Text>
            <Text style={styles.cardContent}>{aiReport.stress_defense}</Text>
          </View>

          <View style={styles.cardBox}>
            <Text style={{ ...styles.cardTitle, color: '#818cf8' }}>5. 시기별 에너지 흐름 (대운과 세운)</Text>
            <Text style={styles.cardContent}>{aiReport.energy_flow}</Text>
          </View>

          <View style={{ ...styles.cardBox, backgroundColor: '#2e1f4d' }}>
            <Text style={{ ...styles.cardTitle, color: '#d8b4fe' }}>6. 성장을 위한 처방전 (솔루션)</Text>
            <Text style={styles.cardContent}>{aiReport.solution}</Text>
          </View>
        </View>

        {/* 하단 면책 문구 */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>본 리포트는 사주 명리학과 심리학적 분석을 바탕으로 작성되었으며, 참고 및 조언의 목적으로만 활용하시기 바랍니다.</Text>
          <Text style={styles.footerText}>© 2026 사주심리 - 사주심리분석서비스</Text>
        </View>
      </Page>
    </Document>
  );
}
