import { useState, useId } from 'react';
import { BarChart3, ShoppingBag, PieChart } from 'lucide-react';
import { LoadingSkeleton, EmptyState } from '../components/ui';
import { CountUpNumber } from './AdminMotion';

const formatCurrency = (val) => {
  const num = Number(val || 0);
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(1)}L`;
  }
  if (num >= 1000) {
    return `₹${(num / 1000).toFixed(num >= 10000 ? 0 : 1)}k`;
  }
  return `₹${Math.round(num)}`;
};

export function KpiSparkline({ values = [], color = '#1A1A1A' }) {
  const gradId = useId();
  const safeValues = values.length >= 2 ? values : [0, 0, ...values];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = max - min || 1;
  const width = 92;
  const height = 34;

  const points = safeValues.map((v, i) => {
    const x = (i / Math.max(1, safeValues.length - 1)) * width;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPoints = `0,${height} ${points.join(' ')} ${width},${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="moises-admin-spark"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} className="moises-admin-spark__area" />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="100"
        points={points.join(' ')}
        className="moises-admin-spark__line"
      />
    </svg>
  );
}

export function KpiMiniBars({ values = [], color = '#1A1A1A' }) {
  const safe = values.length > 0 ? values.slice(-7) : [0, 0, 0, 0, 0, 0];
  const max = Math.max(...safe, 1);

  return (
    <div className="moises-admin-minibars" aria-hidden="true">
      {safe.map((v, i) => {
        const pct = Math.max(14, Math.round((v / max) * 100));
        return (
          <span
            key={i}
            className="moises-admin-minibars__bar"
            style={{
              height: `${pct}%`,
              backgroundColor: i === safe.length - 1 ? color : 'rgba(26, 26, 26, 0.16)',
              '--bar-delay': `${i * 45}ms`,
            }}
          />
        );
      })}
    </div>
  );
}

export function KpiRingGauge({ ratio = 0, color = '#1A1A1A' }) {
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <svg viewBox="0 0 40 40" className="moises-admin-ring" aria-hidden="true">
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke="rgba(26, 26, 26, 0.1)"
        strokeWidth="4"
      />
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 20 20)"
        className="moises-admin-ring__progress"
        style={{
          '--ring-circ': circumference,
          '--ring-offset': dashOffset,
        }}
      />
    </svg>
  );
}

export function RevenueChart({ data = [], loading = false, periodLabel = 'Last 30 Days' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const gradId = useId();

  if (loading) {
    return (
      <div className="moises-admin-pane">
        <div className="moises-admin-pane__head">
          <div>
            <h2 className="moises-admin-pane__title">Revenue Trend</h2>
            <p className="moises-admin-pane__sub">{periodLabel}</p>
          </div>
        </div>
        <LoadingSkeleton count={4} height="34px" />
      </div>
    );
  }

  const hasData = data.length > 0 && data.some((d) => d.revenue > 0);
  const totalRevenue = data.reduce((sum, d) => sum + Number(d.revenue || 0), 0);
  const avgBucketRevenue = data.length > 0 ? totalRevenue / data.length : 0;

  const width = 640;
  const height = 240;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(...data.map((d) => Number(d.revenue || 0)), 1000);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));

  const coords = data.map((d, i) => {
    const x = padL + (i / Math.max(1, data.length - 1)) * plotW;
    const y = padT + plotH - (Number(d.revenue || 0) / maxVal) * plotH;
    return { ...d, x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activePoint = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;
  const avgY = padT + plotH - (avgBucketRevenue / maxVal) * plotH;

  return (
    <section className="moises-admin-pane" aria-label="Revenue chart">
      <div className="moises-admin-pane__head">
        <div>
          <h2 className="moises-admin-pane__title">Revenue</h2>
          <p className="moises-admin-pane__sub">
            {periodLabel} · Avg {formatCurrency(avgBucketRevenue)} / interval
          </p>
        </div>
        <div className="moises-admin-pane__metric tabular-nums">
          <span>Period total</span>
          <strong>
            <CountUpNumber value={Math.round(totalRevenue)} prefix="₹" />
          </strong>
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No revenue records yet"
          description="Revenue points appear automatically as customer orders are placed."
        />
      ) : (
        <div className="moises-admin-chart-wrap">
          {!hasData && (
            <div className="moises-admin-chart-zero-note">
              ₹0 recorded in {periodLabel.toLowerCase()} — axes ready for incoming orders
            </div>
          )}
          <div className="moises-admin-chart-stage">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="moises-admin-svg-chart"
              role="img"
              aria-label={`Revenue chart for ${periodLabel}`}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1A1A1A" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#1A1A1A" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {yTicks.map((tick, idx) => {
                const y = padT + plotH - (tick / maxVal) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={width - padR}
                      y2={y}
                      stroke="rgba(26, 26, 26, 0.08)"
                      strokeDasharray={idx === 0 ? undefined : '3 4'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="moises-admin-axis-label tabular-nums"
                    >
                      {formatCurrency(tick)}
                    </text>
                  </g>
                );
              })}

              {hasData && (
                <line
                  x1={padL}
                  y1={avgY}
                  x2={width - padR}
                  y2={avgY}
                  stroke="#C69749"
                  strokeWidth="1.25"
                  strokeDasharray="5 5"
                  className="moises-admin-chart-avg"
                />
              )}

              {areaPath && (
                <path
                  d={areaPath}
                  fill={`url(#${gradId})`}
                  className="moises-admin-chart-area"
                />
              )}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#1A1A1A"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1000"
                  className="moises-admin-chart-line"
                />
              )}

              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={padT}
                  x2={activePoint.x}
                  y2={padT + plotH}
                  stroke="rgba(26, 26, 26, 0.28)"
                  strokeDasharray="3 3"
                />
              )}

              {coords.map((pt, idx) => {
                const showLabel =
                  coords.length <= 7 || idx === 0 || idx === coords.length - 1 || idx % 2 === 0;
                const isHovered = hoverIdx === idx;
                return (
                  <g key={pt.label + idx}>
                    {showLabel && (
                      <text
                        x={pt.x}
                        y={height - 10}
                        textAnchor="middle"
                        className="moises-admin-axis-label"
                      >
                        {pt.label}
                      </text>
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5.5 : 3.2}
                      fill={isHovered ? '#C69749' : '#1A1A1A'}
                      stroke="#FFFFFF"
                      strokeWidth="1.75"
                      className="moises-admin-chart-dot"
                      style={{ '--dot-delay': `${Math.min(480, idx * 35)}ms` }}
                    />
                    <rect
                      x={pt.x - plotW / Math.max(2, coords.length * 2)}
                      y={padT}
                      width={plotW / Math.max(1, coords.length)}
                      height={plotH + 14}
                      fill="transparent"
                      tabIndex={0}
                      aria-label={`${pt.label}: ₹${Math.round(pt.revenue).toLocaleString()} across ${pt.orders} orders`}
                      onMouseEnter={() => setHoverIdx(idx)}
                      onMouseLeave={() => setHoverIdx(null)}
                      onFocus={() => setHoverIdx(idx)}
                      onBlur={() => setHoverIdx(null)}
                      className="moises-admin-chart-hit"
                    />
                  </g>
                );
              })}
            </svg>

            {activePoint && (
              <div
                className="moises-admin-tooltip"
                style={{
                  left: `${Math.min(78, Math.max(12, (activePoint.x / width) * 100))}%`,
                }}
              >
                <span className="moises-admin-tooltip__date">{activePoint.label}</span>
                <strong className="tabular-nums">
                  ₹{Math.round(activePoint.revenue).toLocaleString()}
                </strong>
                <span className="tabular-nums">
                  {activePoint.orders} {activePoint.orders === 1 ? 'order' : 'orders'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function OrdersChart({ data = [], loading = false, periodLabel = 'Last 30 Days' }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (loading) {
    return (
      <div className="moises-admin-pane">
        <div className="moises-admin-pane__head">
          <div>
            <h2 className="moises-admin-pane__title">Orders Volume</h2>
            <p className="moises-admin-pane__sub">{periodLabel}</p>
          </div>
        </div>
        <LoadingSkeleton count={4} height="34px" />
      </div>
    );
  }

  const totalOrders = data.reduce((sum, d) => sum + Number(d.orders || 0), 0);
  const peakOrders = Math.max(...data.map((d) => Number(d.orders || 0)), 1);

  const width = 460;
  const height = 240;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yMax = Math.max(4, Math.ceil(peakOrders * 1.2));
  const yTicks = [0, Math.round(yMax / 2), yMax];
  const barSlot = plotW / Math.max(1, data.length);
  const barW = Math.min(28, Math.max(10, barSlot * 0.56));

  const activePoint = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;

  return (
    <section className="moises-admin-pane" aria-label="Orders chart">
      <div className="moises-admin-pane__head">
        <div>
          <h2 className="moises-admin-pane__title">Orders</h2>
          <p className="moises-admin-pane__sub">{periodLabel} · Order cadence</p>
        </div>
        <div className="moises-admin-pane__metric tabular-nums">
          <span>Total orders</span>
          <strong>
            <CountUpNumber value={totalOrders} />
          </strong>
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders in range"
          description="Order volume bars will appear here once checkouts occur."
        />
      ) : (
        <div className="moises-admin-chart-wrap">
          <div className="moises-admin-chart-stage">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="moises-admin-svg-chart"
              role="img"
              aria-label={`Orders bar chart for ${periodLabel}`}
            >
              {yTicks.map((tick, idx) => {
                const y = padT + plotH - (tick / yMax) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={width - padR}
                      y2={y}
                      stroke="rgba(26, 26, 26, 0.08)"
                      strokeDasharray={idx === 0 ? undefined : '3 4'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="moises-admin-axis-label tabular-nums"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {data.map((d, idx) => {
                const count = Number(d.orders || 0);
                const xCenter = padL + idx * barSlot + barSlot / 2;
                const barH = count > 0 ? Math.max(4, (count / yMax) * plotH) : 2;
                const y = padT + plotH - barH;
                const isHovered = hoverIdx === idx;
                const showLabel =
                  data.length <= 7 || idx === 0 || idx === data.length - 1 || idx % 2 === 0;

                return (
                  <g key={d.label + idx}>
                    <rect
                      x={xCenter - barW / 2}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="4"
                      fill={
                        count === 0
                          ? 'rgba(26, 26, 26, 0.1)'
                          : isHovered
                          ? '#C69749'
                          : '#1A1A1A'
                      }
                      tabIndex={0}
                      aria-label={`${d.label}: ${count} orders, ₹${Math.round(d.revenue || 0).toLocaleString()}`}
                      onMouseEnter={() => setHoverIdx(idx)}
                      onMouseLeave={() => setHoverIdx(null)}
                      onFocus={() => setHoverIdx(idx)}
                      onBlur={() => setHoverIdx(null)}
                      className="moises-admin-chart-hit moises-admin-chart-bar"
                      style={{ '--bar-delay': `${Math.min(400, idx * 30)}ms` }}
                    />
                    {showLabel && (
                      <text
                        x={xCenter}
                        y={height - 10}
                        textAnchor="middle"
                        className="moises-admin-axis-label"
                      >
                        {d.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {activePoint && (
              <div
                className="moises-admin-tooltip"
                style={{
                  left: `${Math.min(76, Math.max(14, ((hoverIdx + 0.5) / Math.max(1, data.length)) * 100))}%`,
                }}
              >
                <span className="moises-admin-tooltip__date">{activePoint.label}</span>
                <strong className="tabular-nums">
                  {activePoint.orders} {activePoint.orders === 1 ? 'order' : 'orders'}
                </strong>
                <span className="tabular-nums">
                  ₹{Math.round(activePoint.revenue || 0).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

const DONUT_COLORS = ['#1A1A1A', '#C69749', '#6B6560', '#9D7B42', '#3F3D3A'];

export function CategoryShareChart({ categories = [] }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const totalUnits = categories.reduce((sum, c) => sum + Number(c.productCount || 0), 0);
  const totalRevenue = categories.reduce((sum, c) => sum + Number(c.revenue || 0), 0);
  const useRevenue = totalRevenue > 0;
  const denom = useRevenue ? totalRevenue : Math.max(1, totalUnits);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = categories.reduce((acc, cat, idx) => {
    const val = useRevenue ? Number(cat.revenue || 0) : Number(cat.productCount || 0);
    const share = val / denom;
    const len = share * circumference;
    const prevOffset =
      acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    acc.push({
      ...cat,
      share,
      len,
      offset: prevOffset,
      nextOffset: prevOffset + len,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    });
    return acc;
  }, []);

  if (categories.length === 0) {
    return (
      <EmptyState
        icon={PieChart}
        title="No categories available"
        description="Category distribution will appear once products are added."
      />
    );
  }

  return (
    <div className="moises-admin-donut-layout">
      <div className="moises-admin-donut-wrap">
        <svg viewBox="0 0 150 150" className="moises-admin-donut-svg" aria-label="Category share">
          {segments.map((seg, idx) => (
            <circle
              key={seg.category}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoverIdx === idx ? 20 : 16}
              strokeDasharray={`${seg.len} ${circumference}`}
              strokeDashoffset={-seg.offset}
              transform="rotate(-90 75 75)"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="moises-admin-chart-hit moises-admin-donut-segment"
              style={{ '--seg-delay': `${idx * 75}ms` }}
            />
          ))}
        </svg>
        <div className="moises-admin-donut-center">
          <span className="moises-admin-donut-center__label">
            {useRevenue ? 'Revenue' : 'Catalog'}
          </span>
          <strong className="moises-admin-donut-center__val tabular-nums">
            {useRevenue ? (
              <CountUpNumber value={totalRevenue} formatter={formatCurrency} />
            ) : (
              <CountUpNumber value={totalUnits} suffix=" SKUs" />
            )}
          </strong>
        </div>
      </div>

      <ul className="moises-admin-donut-legend">
        {segments.map((seg, idx) => (
          <li
            key={seg.category}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className={hoverIdx === idx ? 'is-active' : ''}
          >
            <span className="moises-admin-donut-swatch" style={{ backgroundColor: seg.color }} />
            <span className="moises-admin-donut-name">{seg.category}</span>
            <span className="moises-admin-donut-meta tabular-nums">
              {Math.round(seg.share * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
