import React, { useState } from 'react';

export default function LineChart({
  data = [],
  height = 220,
  color = 'var(--primary-color)',
  formatX = null,
  formatY = null,
  unitLabel = 'visits',
  emptyText = 'No data available',
  skipNulls = false,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const numericPoints = data
    .map((d, idx) => ({ ...d, idx, num: d.value === null || d.value === undefined ? null : Number(d.value) }))
    .filter((d) => !skipNulls || (d.num !== null && !Number.isNaN(d.num)));

  if (!data || data.length === 0 || (skipNulls && numericPoints.length === 0)) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-soft)', fontSize: '13px' }}>
        {emptyText}
      </div>
    );
  }

  const padding = { top: 25, right: 20, bottom: 30, left: 45 };
  const width = 520;
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const validVals = data
    .map((d) => (d.value === null || d.value === undefined ? null : Number(d.value)))
    .filter((v) => v !== null && !Number.isNaN(v));
  const rawMax = Math.max(...validVals, 1);
  const maxVal = rawMax < 5 ? Math.ceil(rawMax * 10) / 10 : Math.ceil(rawMax);
  const midVal = rawMax < 5 ? Math.round((maxVal / 2) * 10) / 10 : Math.round(maxVal / 2);

  const getX = (idx) =>
    data.length === 1
      ? padding.left + chartWidth / 2
      : padding.left + (idx / (data.length - 1)) * chartWidth;
  const getY = (val) => padding.top + chartHeight - (Math.max(0, val) / maxVal) * chartHeight;

  const formatDateDefault = (dateStr) => {
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return String(dateStr);
    }
  };
  const labelForX = formatX || formatDateDefault;
  const labelForY = formatY || ((v) => String(v));

  // Build line path (splitting segments when skipNulls encounters nulls)
  const segments = [];
  let currentSeg = [];
  data.forEach((d, i) => {
    const val = d.value === null || d.value === undefined ? null : Number(d.value);
    if (skipNulls && (val === null || Number.isNaN(val))) {
      if (currentSeg.length > 0) {
        segments.push(currentSeg);
        currentSeg = [];
      }
    } else {
      currentSeg.push({ x: getX(i), y: getY(val || 0), i, val: val || 0 });
    }
  });
  if (currentSeg.length > 0) segments.push(currentSeg);

  const labelInterval = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} style={{ display: 'block', overflow: 'visible' }}>
        {/* Y Axis Gridlines */}
        <line x1={padding.left} y1={getY(0)} x2={width - padding.right} y2={getY(0)} stroke="var(--border)" strokeWidth="1" strokeDasharray="4 4" />
        <line x1={padding.left} y1={getY(midVal)} x2={width - padding.right} y2={getY(midVal)} stroke="var(--border)" strokeWidth="1" strokeDasharray="4 4" />
        <line x1={padding.left} y1={getY(maxVal)} x2={width - padding.right} y2={getY(maxVal)} stroke="var(--border)" strokeWidth="1" strokeDasharray="4 4" />

        {/* Y Axis Labels */}
        <text x={padding.left - 10} y={getY(0) + 4} textAnchor="end" fontSize="11" fill="var(--text-soft)" fontWeight="600">{labelForY(0)}</text>
        <text x={padding.left - 10} y={getY(midVal) + 4} textAnchor="end" fontSize="11" fill="var(--text-soft)" fontWeight="600">{labelForY(midVal)}</text>
        <text x={padding.left - 10} y={getY(maxVal) + 4} textAnchor="end" fontSize="11" fill="var(--text-soft)" fontWeight="600">{labelForY(maxVal)}</text>

        {/* Filled Area & Line Path per contiguous segment */}
        {segments.map((seg, sIdx) => {
          if (seg.length === 1) {
            return (
              <circle
                key={`pt-${sIdx}`}
                cx={seg[0].x}
                cy={seg[0].y}
                r="4.5"
                fill={color}
              />
            );
          }
          const linePath = `M ${seg.map((p) => `${p.x},${p.y}`).join(' L ')}`;
          const areaPath = `${linePath} L ${seg[seg.length - 1].x},${padding.top + chartHeight} L ${seg[0].x},${padding.top + chartHeight} Z`;
          return (
            <g key={`seg-${sIdx}`}>
              <path d={areaPath} fill={color} opacity="0.12" />
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {skipNulls && seg.map((p) => (
                <circle key={p.i} cx={p.x} cy={p.y} r="3" fill={color} />
              ))}
            </g>
          );
        })}

        {/* X Axis Labels */}
        {data.map((d, i) => {
          const isSelectedLabel = i % labelInterval === 0 || i === data.length - 1;
          if (!isSelectedLabel) return null;
          return (
            <text
              key={i}
              x={getX(i)}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-soft)"
              fontWeight="600"
            >
              {labelForX(d.label)}
            </text>
          );
        })}

        {/* Hover Highlight */}
        {hoveredIdx !== null && data[hoveredIdx] && data[hoveredIdx].value !== null && data[hoveredIdx].value !== undefined && (
          <>
            <line
              x1={getX(hoveredIdx)}
              y1={padding.top}
              x2={getX(hoveredIdx)}
              y2={padding.top + chartHeight}
              stroke="var(--border)"
              strokeWidth="1.5"
            />
            <circle
              cx={getX(hoveredIdx)}
              cy={getY(Number(data[hoveredIdx].value))}
              r="5.5"
              fill={color}
              stroke="var(--surface)"
              strokeWidth="2"
            />
          </>
        )}

        {/* Interactive Hover Zones */}
        {data.map((d, i) => {
          const colWidth = chartWidth / Math.max(data.length - 1, 1);
          return (
            <rect
              key={i}
              x={getX(i) - colWidth / 2}
              y={padding.top}
              width={colWidth}
              height={chartHeight}
              fill="transparent"
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            />
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && data[hoveredIdx].value !== null && data[hoveredIdx].value !== undefined && (
        <div
          style={{
            position: 'absolute',
            top: 6,
            insetInlineEnd: 8,
            background: 'var(--text)',
            color: 'var(--bg)',
            padding: '6px 10px',
            borderRadius: '8px',
            boxShadow: 'var(--shadow-md)',
            fontSize: '11.5px',
            fontWeight: '700',
            textAlign: 'center',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div style={{ opacity: 0.85, fontSize: '10px', fontWeight: '500', marginBottom: '2px' }}>
            {labelForX(data[hoveredIdx].label)}
          </div>
          <div>
            {data[hoveredIdx].tooltip || `${data[hoveredIdx].value} ${unitLabel}`}
          </div>
        </div>
      )}
    </div>
  );
}
