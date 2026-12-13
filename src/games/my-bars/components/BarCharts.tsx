import React from 'react';
import { Compass } from 'lucide-react';
import { WeeklyBarSnapshot } from '../../../types';
import { BARS_SHARED_REFLECTION_LINE } from '../data';

export const BarsReflectionBanner: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`flex items-center gap-2.5 rounded-2xl bg-[#F1EFEA]/85 border border-stone-200 px-4 py-2.5 text-xs sm:text-sm text-stone-700 ${className}`}
  >
    <Compass className="w-4 h-4 text-bm-secondary shrink-0" />
    <span>{BARS_SHARED_REFLECTION_LINE}</span>
  </div>
);

interface MeterBarProps {
  label: string;
  subtitle?: string;
  value: number;
  previewValue?: number; // Ghost bar for What-If Simulator ("Εκτίμηση")
  color?: string;
  compact?: boolean;
}

export const MeterBar: React.FC<MeterBarProps> = ({
  label,
  subtitle,
  value,
  previewValue,
  color = '#0D9488',
  compact = false,
}) => {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)));
  const hasPreview = typeof previewValue === 'number';
  const safePreview = hasPreview
    ? Math.max(0, Math.min(100, Math.round(previewValue)))
    : safeValue;
  const delta = safePreview - safeValue;

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <span className="text-sm font-semibold text-stone-900">{label}</span>
          {subtitle && (
            <span className="ml-2 text-xs text-stone-500">{subtitle}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs sm:text-sm font-semibold tabular-nums">
          <span className="text-stone-800">{safeValue}</span>
          {hasPreview && (
            <>
              <span className="text-stone-400">→</span>
              <span className="text-bm-secondary">{safePreview}</span>
              <span className="text-[11px] font-sans font-medium text-stone-500">
                (Εκτίμηση {delta >= 0 ? `+${delta}` : delta})
              </span>
            </>
          )}
        </div>
      </div>

      <div
        className={`relative w-full overflow-hidden rounded-full bg-stone-100 border border-stone-200/80 ${
          compact ? 'h-2.5' : 'h-3.5'
        }`}
        role="progressbar"
        aria-valuenow={safeValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        {/* Ghost preview bar underneath when increasing */}
        {hasPreview && safePreview > safeValue && (
          <div
            className="absolute inset-y-0 left-0 rounded-full opacity-35 transition-all duration-300"
            style={{
              width: `${safePreview}%`,
              backgroundColor: color,
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.45) 4px, rgba(255,255,255,0.45) 8px)',
            }}
          />
        )}

        {/* Actual bar */}
        <div
          className="relative h-full rounded-full transition-all duration-300"
          style={{
            width: `${hasPreview && safePreview < safeValue ? safePreview : safeValue}%`,
            backgroundColor: color,
          }}
        />

        {/* Ghost reduction marker when decreasing */}
        {hasPreview && safePreview < safeValue && (
          <div
            className="absolute inset-y-0 rounded-r-full opacity-30 transition-all duration-300"
            style={{
              left: `${safePreview}%`,
              width: `${safeValue - safePreview}%`,
              backgroundColor: color,
              backgroundImage:
                'repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(255,255,255,0.6) 4px, rgba(255,255,255,0.6) 8px)',
            }}
          />
        )}
      </div>
    </div>
  );
};

interface EightWeekTrendChartProps {
  snapshots: WeeklyBarSnapshot[];
  currentAverage: number;
  currentWeekKey: string;
}

export const EightWeekTrendChart: React.FC<EightWeekTrendChartProps> = ({
  snapshots,
  currentAverage,
  currentWeekKey,
}) => {
  const points: WeeklyBarSnapshot[] =
    snapshots.length > 0
      ? snapshots.slice(-8)
      : [{ weekKey: currentWeekKey, avgScore: currentAverage }];

  const width = 320;
  const height = 104;
  const padX = 24;
  const padY = 16;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * chartW;
    const y = padY + ((100 - Math.max(0, Math.min(100, pt.avgScore))) / 100) * chartH;
    return { ...pt, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="rounded-2xl border border-stone-200 bg-bm-canvas p-3.5">
      <div className="flex items-center justify-between text-xs text-stone-600 mb-2">
        <span className="font-semibold text-stone-800">Πορεία 8 εβδομάδων</span>
        <span className="font-mono tabular-nums text-stone-500">
          {points.length}/8 εβδ.
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-24 overflow-visible"
        role="img"
        aria-label="Γράφημα συνολικής προόδου 8 εβδομάδων"
      >
        {/* Reference horizontal guide lines at 25, 50, 75 */}
        {[25, 50, 75].map((val) => {
          const y = padY + ((100 - val) / 100) * chartH;
          return (
            <line
              key={val}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#E7E5E4"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#0D9488"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c, idx) => (
          <g key={`${c.weekKey}-${idx}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r={idx === coords.length - 1 ? 4.5 : 3.5}
              fill={idx === coords.length - 1 ? '#E05A47' : '#0D9488'}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x={c.x}
              y={c.y - 8}
              textAnchor="middle"
              className="fill-stone-600 text-[9px] font-mono"
            >
              {c.avgScore}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-stone-500 mt-1 font-mono">
        <span>{points[0]?.weekKey.replace(/^\d{4}-/, '')}</span>
        {points.length > 1 && (
          <span>{points[points.length - 1]?.weekKey.replace(/^\d{4}-/, '')}</span>
        )}
      </div>
    </div>
  );
};
