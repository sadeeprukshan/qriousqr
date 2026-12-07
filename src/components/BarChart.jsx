import React, { useState } from 'react';

// Supports both the legacy horizontal product-clicks bar chart (default)
// and a vertical SVG column chart (`variant="vertical"`) with optional stacked highlight (e.g. late orders).
export default function BarChart({
  data = [],
  color = 'var(--primary-color)',
  highlightColor = 'var(--kr-late, hsl(0, 74%, 50%))',
  variant = 'horizontal',
  height = 220,
  labelStep = 1,
  showValues = false,
  legend = null,
  emptyText = 'No product clicks yet.',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (variant === 'vertical') {
    if (!data || data.length === 0) {
      return (
        <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-soft)', fontSize: '13px' }}>
          {emptyText}
        </div>
      );
    }

    const width = 520;
    const padding = { top: 22, right: 14, bottom: 34, left: 38 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const maxVal = Math.max(...data.map((d) => Number(d.value || 0)), 1);
    const midVal = Math.round(maxVal / 2);

    const slotW = chartW / Math.max(data.length, 1);
    const barW = Math.max(6, Math.min(34, slotW * 0.68));
    const getY = (v) => padding.top + chartH - (Math.max(0, v) / maxVal) * chartH;

    return (
      <div style={{ position: 'relative', width: '100%' }}>
        {legend && (
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'flex-end', marginBottom: '6px', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: color, display: 'inline-block' }} />
              {legend.base}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: highlightColor, display: 'inline-block' }} />
              {legend.highlight}
            </span>
          </div>
        )}

        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} style={{ display: 'block', overflow: 'visible' }}>
          {/* Y gridlines */}
          {[0, midVal, maxVal].map((val, idx) => (
            <g key={idx}>
              <line
                x1={padding.left}
                y1={getY(val)}
                x2={width - padding.right}
                y2={getY(val)}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={padding.left - 8}
                y={getY(val) + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-soft)"
                fontWeight="600"
              >
                {val}
              </text>
            </g>
          ))}

          {/* Bars */}
          {data.map((d, i) => {
            const total = Math.max(0, Number(d.value || 0));
            const hi = Math.min(total, Math.max(0, Number(d.highlightValue || 0)));
            const base = Math.max(0, total - hi);
            const cx = padding.left + i * slotW + slotW / 2;
            const x = cx - barW / 2;

            const totalTop = getY(total);
            const baseTop = getY(base);
            const baseH = Math.max(0, padding.top + chartH - baseTop);
            const hiH = Math.max(0, baseTop - totalTop);
            const showLabel = i % labelStep === 0 || i === data.length - 1;

            return (
              <g
                key={d.key || `${d.label}-${i}`}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Invisible hit target */}
                <rect
                  x={padding.left + i * slotW}
                  y={padding.top}
                  width={slotW}
                  height={chartH}
                  fill="transparent"
                />

                {/* Base bar */}
                {baseH > 0 && (
                  <rect
                    x={x}
                    y={baseTop}
                    width={barW}
                    height={baseH}
                    rx={hiH > 0 ? 0 : 4}
                    fill={color}
                    opacity={hoveredIdx === null || hoveredIdx === i ? 1 : 0.65}
                  />
                )}

                {/* Highlight stacked bar (e.g. Late orders) */}
                {hiH > 0 && (
                  <rect
                    x={x}
                    y={totalTop}
                    width={barW}
                    height={hiH}
                    rx={3}
                    fill={highlightColor}
                    opacity={hoveredIdx === null || hoveredIdx === i ? 1 : 0.75}
                  />
                )}

                {/* Optional top value label */}
                {showValues && total > 0 && (
                  <text
                    x={cx}
                    y={Math.max(12, totalTop - 5)}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--text-muted)"
                    fontWeight="700"
                  >
                    {d.valueLabel || total}
                  </text>
                )}

                {/* X label */}
                {showLabel && (
                  <text
                    x={cx}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--text-soft)"
                    fontWeight="600"
                  >
                    {d.label}
                  </text>
                )}

                {/* Optional subLabel (e.g. avg cooking time under station bar) */}
                {d.subLabel && (
                  <text
                    x={cx}
                    y={height - 2}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="var(--text-muted)"
                    fontWeight="700"
                  >
                    {d.subLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            style={{
              position: 'absolute',
              top: 6,
              insetInlineEnd: 8,
              background: 'var(--text)',
              color: 'var(--bg)',
              padding: '6px 10px',
              borderRadius: '8px',
              fontSize: '11.5px',
              fontWeight: 700,
              pointerEvents: 'none',
              zIndex: 10,
              boxShadow: 'var(--shadow-md)',
            }}
          >
            {data[hoveredIdx].tooltip || `${data[hoveredIdx].label}: ${data[hoveredIdx].value}`}
          </div>
        )}
      </div>
    );
  }

  // Legacy horizontal product clicks chart
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-soft)' }}>
        {emptyText}
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.count), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {data.map((item, idx) => {
        const percentage = Math.round((item.count / maxVal) * 100);
        const name = item.name_en || 'Unknown Product';
        const initial = name.charAt(0).toUpperCase();

        return (
          <div key={item.id || idx} style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
            {item.image_url ? (
              <img
                src={item.image_url}
                alt=""
                style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1px solid var(--border)' }}
              />
            ) : (
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                backgroundColor: 'var(--surface-2)',
                color: 'var(--text-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '700',
                fontSize: '15px',
                flexShrink: 0,
                border: '1px solid var(--border)',
              }}>
                {initial}
              </div>
            )}

            <div style={{ width: '120px', minWidth: '120px', fontSize: '13.5px', fontWeight: '600', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: 0 }}>
              {name}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <svg width="100%" height="8" style={{ display: 'block', overflow: 'visible' }}>
                <rect width="100%" height="8" rx="4" fill="var(--surface-2)" />
                <rect
                  width={`${percentage}%`}
                  height="8"
                  rx="4"
                  fill={color}
                  style={{ transition: 'width 0.8s ease-out' }}
                />
              </svg>
            </div>

            <div style={{ width: '40px', fontSize: '13px', fontWeight: '700', color: 'var(--text-soft)', flexShrink: 0, textAlign: 'right' }}>
              {item.count}
            </div>
          </div>
        );
      })}
    </div>
  );
}
