'use client';

import React from 'react';

interface DBNChartProps {
  probability: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH' | string;
  size?: number;
}

export default function DBNChart({ probability, level, size = 180 }: DBNChartProps) {
  const normProb = Math.min(Math.max(probability, 0), 1);
  const percent = Math.round(normProb * 100);

  // SVG Gauge calculations
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Semi-circle gauge (180 degrees)
  const arcLength = Math.PI * radius;
  const strokeDashoffset = arcLength - (normProb * arcLength);

  const colors = {
    LOW: { stroke: '#10b981', text: 'text-emerald-400', glow: 'rgba(16, 185, 129, 0.25)' },
    MEDIUM: { stroke: '#f59e0b', text: 'text-amber-400', glow: 'rgba(245, 158, 11, 0.25)' },
    HIGH: { stroke: '#ef4444', text: 'text-rose-400', glow: 'rgba(239, 68, 68, 0.25)' },
  }[(level || 'LOW').toUpperCase()] || { stroke: '#06b6d4', text: 'text-cyan-400', glow: 'rgba(6, 182, 212, 0.25)' };

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative" style={{ width: size, height: size / 1.7 }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transform -rotate-180"
          style={{ overflow: 'visible' }}
        >
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1e2d45"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
          />
          {/* Active Risk gauge */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={colors.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.4s ease',
              filter: `drop-shadow(0 0 6px ${colors.glow})`,
            }}
          />
        </svg>

        {/* Center risk value */}
        <div className="absolute inset-0 top-6 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {percent}%
          </span>
          <span className={`text-xs font-bold font-mono uppercase tracking-wider ${colors.text}`}>
            {level} RISK
          </span>
        </div>
      </div>

      {/* Threshold markings */}
      <div className="flex items-center justify-between w-full max-w-[200px] text-[10px] font-mono text-gray-500 pt-1">
        <span>0% (Safe)</span>
        <span>40%</span>
        <span>70%</span>
        <span>100% (High)</span>
      </div>
    </div>
  );
}
