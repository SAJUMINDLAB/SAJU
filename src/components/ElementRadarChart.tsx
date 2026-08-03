'use client';

import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import type { ElementBalance } from '@/types/saju';

interface ElementRadarChartProps {
  balance: ElementBalance;
  dayMasterElement?: string;
  favorableElement?: string;
}

const ELEMENT_COLORS = {
  'wood': '#22c55e', // green
  'fire': '#ef4444', // red
  'earth': '#eab308', // yellow
  'metal': '#f8fafc', // white
  'water': '#3b82f6', // blue
};

const ELEMENT_LABELS = {
  'wood': '목(木)',
  'fire': '화(火)',
  'earth': '토(土)',
  'metal': '금(金)',
  'water': '수(水)',
};

export default function ElementRadarChart({ balance, dayMasterElement, favorableElement }: ElementRadarChartProps) {
  const data = [
    { subject: '목(木)', value: balance.wood || 0, fullMark: 15, key: 'wood' },
    { subject: '화(火)', value: balance.fire || 0, fullMark: 15, key: 'fire' },
    { subject: '토(土)', value: balance.earth || 0, fullMark: 15, key: 'earth' },
    { subject: '금(金)', value: balance.metal || 0, fullMark: 15, key: 'metal' },
    { subject: '수(水)', value: balance.water || 0, fullMark: 15, key: 'water' },
  ];

  // 커스텀 라벨 렌더러: 각 오행의 색상을 입히고, 나의 오행/이로운 오행 뱃지를 추가합니다.
  const renderCustomAxisTick = ({ payload, x, y, textAnchor, stroke, radius }: any) => {
    const item = data.find(d => d.subject === payload.value);
    const elementKey = item ? item.key : '';
    const color = item ? ELEMENT_COLORS[elementKey as keyof typeof ELEMENT_COLORS] : '#fff';
    
    let badges = [];
    
    if (elementKey === dayMasterElement) {
      badges.push({ text: '나의 일간', color: '#fcd34d' }); // 밝은 노란색 (이로운 오행과 동일하게)
    }
    if (elementKey === favorableElement) {
      badges.push({ text: '이로운 오행', color: '#fcd34d' }); // 밝은 노란색
    }

    return (
      <g transform={`translate(${x},${y})`}>
        <text 
          x={0} 
          y={0} 
          dy={badges.length > 0 ? -10 : 4} 
          textAnchor={textAnchor} 
          fill={color}
          className="text-[15px] font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]"
        >
          {payload.value}
        </text>
        {badges.map((badge, idx) => (
          <text
            key={idx}
            x={0}
            y={10 + (idx * 14)}
            textAnchor={textAnchor}
            fill={badge.color}
            className="text-[12px] font-black drop-shadow-[0_2px_4px_rgba(0,0,0,1)]"
          >
            [{badge.text}]
          </text>
        ))}
      </g>
    );
  };

  return (
    <div className="w-full h-64 sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="#334155" />
          <PolarAngleAxis dataKey="subject" tick={renderCustomAxisTick} />
          <PolarRadiusAxis angle={30} domain={[0, 'dataMax + 1']} tick={false} axisLine={false} />
          <Radar
            name="오행 분포"
            dataKey="value"
            stroke="#a78bfa"
            strokeWidth={2}
            fill="#8b5cf6"
            fillOpacity={0.4}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
