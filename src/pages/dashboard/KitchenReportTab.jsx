import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../../context/LanguageContext.jsx';
import { getKitchenReport } from '../../services/counterService.js';
import BarChart from '../../components/BarChart.jsx';
import LineChart from '../../components/LineChart.jsx';
import QSuccessToast from '../../components/QSuccessToast.jsx';
import {
  KR_TEXT,
  countRangeDays,
  formatDuration,
  formatHourRange,
  formatLocalDateTime,
  formatPct,
  formatShortDate,
  getPresetRange,
  secToMinutes,
} from '../../lib/kitchenReportUtils.js';
import './KitchenReportTab.css';

const PAGE_SIZE = 50;

export default function KitchenReportTab({ company, branches = [] }) {
  const { lang, toggleLang, isRTL } = useLang();
  const t = KR_TEXT[lang] || KR_TEXT.en;

  const browserTz = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh',
    []
  );

  const initial7d = useMemo(() => getPresetRange('7d'), []);
  const [preset, setPreset] = useState('7d');
  const [fromDate, setFromDate] = useState(initial7d.from);
  const [toDate, setToDate] = useState(initial7d.to);
  const [customFrom, setCustomFrom] = useState(initial7d.from);
  const [customTo, setCustomTo] = useState(initial7d.to);
  const [rangeError, setRangeError] = useState('');

  const [branchId, setBranchId] = useState('');
  const [lateInput, setLateInput] = useState('');
  const [appliedLate, setAppliedLate] = useState(null); // null -> backend KDS default
  const lateInitializedRef = useRef(false);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Orders table local filters & pagination
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [lateOnly, setLateOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [expandedOrderIds, setExpandedOrderIds] = useState({});

  // Exports & Print state
  const [exportingExcel, setExportingExcel] = useState(false);
  const [printMode, setPrintMode] = useState(null); // null | 'data' | 'charts'
  const [toast, setToast] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getKitchenReport({
        from: fromDate,
        to: toDate,
        branchId: branchId || null,
        tz: browserTz,
        lateMinutes: appliedLate,
      });
      setReport(data);
      if (!lateInitializedRef.current && data?.late_minutes !== undefined && data?.late_minutes !== null) {
        lateInitializedRef.current = true;
        setLateInput(String(data.late_minutes));
      }
    } catch (err) {
      const msg = (err.message || '').toLowerCase();
      if (msg.includes('not_authorized')) {
        setError(t.errNotAuthorized);
      } else if (msg.includes('invalid_date')) {
        setError(t.errRangeMax);
      } else {
        setError(t.errLoad);
      }
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, branchId, browserTz, appliedLate, t.errNotAuthorized, t.errRangeMax, t.errLoad]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [orderSearch, statusFilter, sourceFilter, lateOnly, fromDate, toDate, branchId, appliedLate]);

  // Clean up print mode on afterprint or unmount
  useEffect(() => {
    const onAfterPrint = () => {
      document.documentElement.removeAttribute('data-kr-print');
      setPrintMode(null);
    };
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('afterprint', onAfterPrint);
      document.documentElement.removeAttribute('data-kr-print');
    };
  }, []);

  const handleSelectPreset = (nextPreset) => {
    setPreset(nextPreset);
    setRangeError('');
    if (nextPreset === 'custom') {
      setCustomFrom(fromDate);
      setCustomTo(toDate);
      return;
    }
    const r = getPresetRange(nextPreset);
    setFromDate(r.from);
    setToDate(r.to);
    setCustomFrom(r.from);
    setCustomTo(r.to);
  };

  const handleApplyCustomRange = (e) => {
    e.preventDefault();
    setRangeError('');
    if (!customFrom || !customTo || customFrom > customTo) {
      setRangeError(t.errRangeOrder);
      return;
    }
    const days = countRangeDays(customFrom, customTo);
    if (days > 366) {
      setRangeError(t.errRangeMax);
      return;
    }
    setFromDate(customFrom);
    setToDate(customTo);
  };

  // Debounce late minutes changes so typing updates cleanly
  useEffect(() => {
    if (!lateInitializedRef.current) return;
    if (lateInput === '') return;
    const n = parseInt(lateInput, 10);
    if (Number.isNaN(n) || n < 1 || n > 240) return;
    if (n === appliedLate || (appliedLate === null && report?.late_minutes === n)) return;
    const timer = setTimeout(() => {
      setAppliedLate(n);
    }, 350);
    return () => clearTimeout(timer);
  }, [lateInput, appliedLate, report?.late_minutes]);

  const handleExportExcel = async () => {
    if (!report || exportingExcel) return;
    setExportingExcel(true);
    try {
      const { exportKitchenReportExcel } = await import('../../lib/kitchenReportExcel.js');
      await exportKitchenReportExcel(report, lang);
    } catch (err) {
      console.error('Excel export failed:', err);
      setToast(t.errLoad);
    } finally {
      setExportingExcel(false);
    }
  };

  const handlePrintPdf = (mode) => {
    if (!report) return;
    setToast(t.printHint);
    document.documentElement.setAttribute('data-kr-print', mode);
    setPrintMode(mode);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const summary = report?.summary || {};
  const timings = report?.timings || {};
  const tz = report?.timezone || browserTz;

  const companyName = isRTL
    ? report?.company?.name_ar || report?.company?.name_en || company?.name_ar || company?.name_en || 'QriousQR'
    : report?.company?.name_en || report?.company?.name_ar || company?.name_en || company?.name_ar || 'QriousQR';
  const companyLogo = report?.company?.logo_url || company?.logo_url || null;
  const activeBranchLabel = report?.branch
    ? (isRTL ? report.branch.name_ar || report.branch.name_en : report.branch.name_en || report.branch.name_ar)
    : t.allBranches;

  // Chart data derivations
  const hourBarData = useMemo(
    () =>
      (report?.by_hour || []).map((h) => ({
        key: `h-${h.hour}`,
        label: String(h.hour).padStart(2, '0'),
        value: Number(h.orders || 0),
        highlightValue: Number(h.late || 0),
        tooltip: `${formatHourRange(h.hour)}: ${h.orders || 0} ${t.unitOrders}${h.late ? ` (${h.late} ${t.legendLate})` : ''}`,
      })),
    [report?.by_hour, t]
  );

  const hourLineData = useMemo(
    () =>
      (report?.by_hour || []).map((h) => ({
        label: String(h.hour).padStart(2, '0'),
        value: secToMinutes(h.avg_kitchen),
        tooltip: h.avg_kitchen !== null && h.avg_kitchen !== undefined
          ? `${formatHourRange(h.hour)}: ${formatDuration(h.avg_kitchen)}`
          : '-',
      })),
    [report?.by_hour]
  );

  const dayBarData = useMemo(
    () =>
      (report?.by_day || []).map((d) => ({
        key: d.date,
        label: formatShortDate(d.date, lang),
        value: Number(d.orders || 0),
        highlightValue: Number(d.late || 0),
        tooltip: `${d.date}: ${d.orders || 0} ${t.unitOrders}${d.late ? ` (${d.late} ${t.legendLate})` : ''}`,
      })),
    [report?.by_day, lang, t]
  );

  const dayLineData = useMemo(
    () =>
      (report?.by_day || []).map((d) => ({
        label: d.date,
        value: secToMinutes(d.avg_kitchen),
        tooltip: d.avg_kitchen !== null && d.avg_kitchen !== undefined
          ? `${d.date}: ${formatDuration(d.avg_kitchen)}`
          : '-',
      })),
    [report?.by_day]
  );

  const bucketBarData = useMemo(
    () =>
      (report?.kitchen_buckets || []).map((b) => ({
        key: b.label,
        label: b.label,
        value: Number(b.count || 0),
        tooltip: `${b.label} ${t.unitMin}: ${b.count || 0} ${t.unitOrders}`,
      })),
    [report?.kitchen_buckets, t]
  );

  const sourceBarData = useMemo(
    () =>
      (report?.by_source || []).map((src) => ({
        key: src.source,
        label: t.sources[src.source] || src.source,
        value: Number(src.orders || 0),
        highlightValue: Number(src.late || 0),
        tooltip: `${t.sources[src.source] || src.source}: ${src.orders || 0} ${t.unitOrders}`,
      })),
    [report?.by_source, t]
  );

  const weekdayBarData = useMemo(
    () =>
      (report?.by_weekday || []).map((w) => ({
        key: `w-${w.isodow}`,
        label: t.weekdays[w.isodow] || String(w.isodow),
        value: Number(w.orders || 0),
        tooltip: `${t.weekdays[w.isodow] || w.isodow}: ${w.orders || 0} ${t.unitOrders}`,
      })),
    [report?.by_weekday, t]
  );

  const stationBarData = useMemo(
    () =>
      (report?.by_station || []).map((st, idx) => ({
        key: st.device_id || `st-${idx}`,
        label: st.name || '-',
        subLabel: st.avg_prep !== null && st.avg_prep !== undefined ? formatDuration(st.avg_prep) : '',
        value: Number(st.orders || 0),
        tooltip: `${st.name}: ${st.orders || 0} ${t.unitOrders} (${t.colAvgPrep}: ${formatDuration(st.avg_prep)})`,
      })),
    [report?.by_station, t]
  );

  const timingStageRows = useMemo(
    () => [
      { key: 'queue', label: t.stageQueue, data: timings.queue || {} },
      { key: 'prep', label: t.stagePrep, data: timings.prep || {} },
      { key: 'kitchen', label: t.stageKitchen, data: timings.kitchen || {} },
      { key: 'pickup', label: t.stagePickup, data: timings.pickup || {} },
      { key: 'total', label: t.stageTotal, data: timings.total || {} },
    ],
    [timings, t]
  );

  // Filtered & paginated orders
  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (report?.orders || []).filter((o) => {
      if (q && !String(o.order_number || '').toLowerCase().includes(q)) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && o.source !== sourceFilter) return false;
      if (lateOnly && !o.late) return false;
      return true;
    });
  }, [report?.orders, orderSearch, statusFilter, sourceFilter, lateOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedOrders = filteredOrders.slice(pageStart, pageStart + PAGE_SIZE);

  const toggleOrderExpand = (id) =>
    setExpandedOrderIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const hasStations = (report?.by_station || []).length > 0;
  const showByBranch = !branchId && (report?.by_branch || []).length > 0;
  const hasOrders = (summary.orders || 0) > 0;

  const renderAllCharts = (forPrint = false) => {
    const h = forPrint ? 175 : 220;
    const cardCls = forPrint ? 'kr-print-chart-card' : 'kr-card';
    const dayLabelStep = Math.max(1, Math.ceil(dayBarData.length / 7));

    return (
      <div className={forPrint ? 'kr-print-charts-grid' : 'kr-charts-grid'}>
        {/* 1. Orders by hour (24h, late highlighted) */}
        <div className={cardCls} data-chart="orders-by-hour">
          {forPrint ? <h4>{t.chartOrdersByHour}</h4> : <h3 className="kr-card-title">{t.chartOrdersByHour}</h3>}
          <BarChart
            variant="vertical"
            data={hourBarData}
            height={h}
            labelStep={2}
            color="var(--kr-accent)"
            highlightColor="var(--kr-late)"
            legend={{ base: t.legendOnTime, highlight: t.legendLate }}
            emptyText={t.noData}
          />
        </div>

        {/* 2. Average kitchen time by hour (line, minutes) */}
        <div className={cardCls} data-chart="avg-kitchen-by-hour">
          {forPrint ? <h4>{t.chartAvgKitchenByHour}</h4> : <h3 className="kr-card-title">{t.chartAvgKitchenByHour}</h3>}
          <LineChart
            data={hourLineData}
            height={h}
            color="var(--kr-teal)"
            formatX={(l) => l}
            formatY={(v) => `${v}${t.unitMin}`}
            unitLabel={t.unitMin}
            emptyText={t.noData}
            skipNulls
          />
        </div>

        {/* 3a. Orders per day (bars) */}
        <div className={cardCls} data-chart="orders-by-day">
          {forPrint ? <h4>{t.chartOrdersByDay}</h4> : <h3 className="kr-card-title">{t.chartOrdersByDay}</h3>}
          <BarChart
            variant="vertical"
            data={dayBarData}
            height={h}
            labelStep={dayLabelStep}
            color="var(--kr-accent)"
            highlightColor="var(--kr-late)"
            legend={{ base: t.legendOnTime, highlight: t.legendLate }}
            emptyText={t.noData}
          />
        </div>

        {/* 3b. Average kitchen time per day (line, minutes) */}
        <div className={cardCls} data-chart="avg-kitchen-by-day">
          {forPrint ? <h4>{t.chartAvgKitchenByDay}</h4> : <h3 className="kr-card-title">{t.chartAvgKitchenByDay}</h3>}
          <LineChart
            data={dayLineData}
            height={h}
            color="var(--kr-teal)"
            formatX={(l) => formatShortDate(l, lang)}
            formatY={(v) => `${v}${t.unitMin}`}
            unitLabel={t.unitMin}
            emptyText={t.noData}
            skipNulls
          />
        </div>

        {/* 4. Kitchen time distribution (buckets) */}
        <div className={cardCls} data-chart="kitchen-buckets">
          {forPrint ? <h4>{t.chartKitchenBuckets}</h4> : <h3 className="kr-card-title">{t.chartKitchenBuckets}</h3>}
          <BarChart
            variant="vertical"
            data={bucketBarData}
            height={h}
            color="var(--kr-teal)"
            showValues
            emptyText={t.noData}
          />
        </div>

        {/* 5. Orders by source */}
        <div className={cardCls} data-chart="orders-by-source">
          {forPrint ? <h4>{t.chartOrdersBySource}</h4> : <h3 className="kr-card-title">{t.chartOrdersBySource}</h3>}
          <BarChart
            variant="vertical"
            data={sourceBarData}
            height={h}
            color="var(--kr-info)"
            highlightColor="var(--kr-late)"
            showValues
            emptyText={t.noData}
          />
        </div>

        {/* 6. Orders by weekday */}
        <div className={cardCls} data-chart="orders-by-weekday">
          {forPrint ? <h4>{t.chartOrdersByWeekday}</h4> : <h3 className="kr-card-title">{t.chartOrdersByWeekday}</h3>}
          <BarChart
            variant="vertical"
            data={weekdayBarData}
            height={h}
            color="var(--kr-accent)"
            showValues
            emptyText={t.noData}
          />
        </div>

        {/* 7. Kitchen stations (only when by_station has rows) */}
        {hasStations && (
          <div className={cardCls} data-chart="kitchen-stations">
            {forPrint ? <h4>{t.chartStations}</h4> : <h3 className="kr-card-title">{t.chartStations}</h3>}
            <BarChart
              variant="vertical"
              data={stationBarData}
              height={h}
              color="var(--kr-ok)"
              showValues
              emptyText={t.noData}
            />
          </div>
        )}
      </div>
    );
  };

  const renderPrintHeader = () => (
    <div className="kr-print-header">
      <div className="kr-print-brand">
        {companyLogo && <img src={companyLogo} alt={companyName} className="kr-print-logo" />}
        <div>
          <h1 className="kr-print-title">{companyName} - {t.title}</h1>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {t.branch}: <strong>{activeBranchLabel}</strong>
          </div>
        </div>
      </div>
      <div className="kr-print-meta">
        <div><strong>{t.periodLabel}:</strong> {report.from} - {report.to}</div>
        <div><strong>{t.timezoneLabel}:</strong> {tz} · <strong>{t.lateThresholdLabel}:</strong> {report.late_minutes} {t.minutesShort}</div>
        <div><strong>{t.generatedAt}:</strong> {formatLocalDateTime(report.generated_at, lang, tz)}</div>
      </div>
    </div>
  );

  const renderPrintKpis = () => (
    <div className="kr-print-kpi-grid">
      <div className="kr-print-kpi">
        <div className="kr-print-kpi-label">{t.kpiOrders}</div>
        <div className="kr-print-kpi-val">{summary.orders ?? 0}</div>
        <div className="kr-print-kpi-sub">
          {t.kpiReady}: {summary.ready ?? 0} · {t.kpiDelivered}: {summary.delivered ?? 0} · {t.kpiCancelled}: {summary.cancelled ?? 0} · {t.kpiOpen}: {summary.open ?? 0}
        </div>
      </div>
      <div className="kr-print-kpi">
        <div className="kr-print-kpi-label">{t.kpiKitchenTime}</div>
        <div className="kr-print-kpi-val">{formatDuration(timings.kitchen?.avg)}</div>
        <div className="kr-print-kpi-sub">
          {t.kpiMedian}: {formatDuration(timings.kitchen?.median)} · {t.kpiP90}: {formatDuration(timings.kitchen?.p90)}
        </div>
      </div>
      <div className="kr-print-kpi">
        <div className="kr-print-kpi-label">{t.kpiCookingTime} / {t.kpiWaitBeforeStart}</div>
        <div className="kr-print-kpi-val">{formatDuration(timings.prep?.avg)} / {formatDuration(timings.queue?.avg)}</div>
        <div className="kr-print-kpi-sub">{t.kpiPickupWait}: {formatDuration(timings.pickup?.avg)}</div>
      </div>
      <div className="kr-print-kpi">
        <div className="kr-print-kpi-label">{t.kpiOnTime} / {t.kpiCancelledPct}</div>
        <div className="kr-print-kpi-val">{formatPct(summary.on_time_pct)} / {formatPct(summary.cancel_pct)}</div>
        <div className="kr-print-kpi-sub">{t.kpiLateCount(summary.late ?? 0)} ({t.kpiLateRule(report.late_minutes)})</div>
      </div>
      <div className="kr-print-kpi">
        <div className="kr-print-kpi-label">{t.kpiRecallsUndos} / {t.kpiBusiestHour}</div>
        <div className="kr-print-kpi-val">{summary.recalls ?? 0} / {summary.undos ?? 0}</div>
        <div className="kr-print-kpi-sub">{formatHourRange(summary.busiest_hour)}</div>
      </div>
    </div>
  );

  return (
    <div className="kr-root" dir={isRTL ? 'rtl' : 'ltr'}>
      <QSuccessToast message={toast} visible={!!toast} durationMs={3500} onDismiss={() => setToast('')} />

      {/* ==================== SCREEN UI ==================== */}
      <div className="kr-screen-only" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Filter bar */}
        <div className="kr-card kr-filters">
          <div className="kr-filter-row">
            <div className="kr-presets" role="group" aria-label={t.periodLabel}>
              {[
                ['today', t.presetToday],
                ['yesterday', t.presetYesterday],
                ['7d', t.preset7d],
                ['30d', t.preset30d],
                ['month', t.presetMonth],
                ['custom', t.presetCustom],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  className={`kr-preset-btn ${preset === key ? 'kr-preset-btn--active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="kr-exports">
              <button
                type="button"
                className="kr-btn kr-btn--primary"
                disabled={!report || loading || exportingExcel}
                onClick={handleExportExcel}
              >
                {exportingExcel ? t.exporting : t.exportExcel}
              </button>
              <button
                type="button"
                className="kr-btn"
                disabled={!report || loading}
                onClick={() => handlePrintPdf('data')}
              >
                {t.exportPdfData}
              </button>
              <button
                type="button"
                className="kr-btn"
                disabled={!report || loading}
                onClick={() => handlePrintPdf('charts')}
              >
                {t.exportPdfCharts}
              </button>
              <button type="button" className="kr-btn" onClick={toggleLang}>
                {t.langSwitch}
              </button>
            </div>
          </div>

          <div className="kr-filter-row">
            <div className="kr-controls">
              {preset === 'custom' && (
                <form onSubmit={handleApplyCustomRange} style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                  <label className="kr-field">
                    <span>{t.from}</span>
                    <input
                      type="date"
                      className="kr-input"
                      value={customFrom}
                      onChange={(e) => { setCustomFrom(e.target.value); setRangeError(''); }}
                    />
                  </label>
                  <label className="kr-field">
                    <span>{t.to}</span>
                    <input
                      type="date"
                      className="kr-input"
                      value={customTo}
                      onChange={(e) => { setCustomTo(e.target.value); setRangeError(''); }}
                    />
                  </label>
                  <button type="submit" className="kr-btn kr-btn--primary">
                    {t.apply}
                  </button>
                </form>
              )}

              <label className="kr-field">
                <span>{t.branch}</span>
                <select
                  className="kr-select"
                  aria-label={t.branch}
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  <option value="">{t.allBranches}</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {isRTL ? b.name_ar || b.name_en : b.name_en || b.name_ar}
                    </option>
                  ))}
                </select>
              </label>

              <label className="kr-field">
                <span>{t.lateAfter}</span>
                <input
                  type="number"
                  min={1}
                  max={240}
                  className="kr-input kr-input--sm"
                  aria-label={t.lateAfter}
                  value={lateInput}
                  onChange={(e) => setLateInput(e.target.value)}
                />
              </label>
            </div>

            <div className="kr-tz-note">
              {t.timezoneLabel}: {tz}
            </div>
          </div>

          {rangeError && (
            <div className="kr-alert kr-alert--error" role="alert">
              {rangeError}
            </div>
          )}
        </div>

        {/* Loading / Error / Empty */}
        {error && (
          <div className="kr-alert kr-alert--error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="kr-card" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--kr-soft)' }}>
            {t.loading}
          </div>
        ) : !report ? null : !hasOrders ? (
          <div className="kr-empty">
            <h3>{t.emptyTitle}</h3>
            <p>{t.emptyDesc}</p>
          </div>
        ) : (
          <>
            {/* Truncation & Ready-without-Start info banners */}
            {report.orders_truncated && (
              <div className="kr-alert kr-alert--warn">{t.truncatedNote}</div>
            )}
            {(summary.ready_without_start || 0) > 0 && (
              <div className="kr-alert kr-alert--info">
                {t.readyWithoutStartNote(summary.ready_without_start)}
              </div>
            )}

            {/* KPI Cards */}
            <div className="kr-kpi-grid">
              <div className="kr-kpi-card" data-kpi="orders">
                <span className="kr-kpi-label">{t.kpiOrders}</span>
                <span className="kr-kpi-val">{summary.orders ?? 0}</span>
                <span className="kr-kpi-sub">
                  {t.kpiReady}: {summary.ready ?? 0} · {t.kpiDelivered}: {summary.delivered ?? 0} · {t.kpiCancelled}: {summary.cancelled ?? 0} · {t.kpiOpen}: {summary.open ?? 0}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="kitchen-time">
                <span className="kr-kpi-label">{t.kpiKitchenTime}</span>
                <span className="kr-kpi-val">{formatDuration(timings.kitchen?.avg)}</span>
                <span className="kr-kpi-sub">
                  {t.kpiMedian}: {formatDuration(timings.kitchen?.median)} · {t.kpiP90}: {formatDuration(timings.kitchen?.p90)}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="cooking-time">
                <span className="kr-kpi-label">{t.kpiCookingTime}</span>
                <span className="kr-kpi-val">{formatDuration(timings.prep?.avg)}</span>
                <span className="kr-kpi-sub">
                  {t.colCount}: {timings.prep?.count ?? 0}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="wait-before-start">
                <span className="kr-kpi-label">{t.kpiWaitBeforeStart}</span>
                <span className="kr-kpi-val">{formatDuration(timings.queue?.avg)}</span>
                <span className="kr-kpi-sub">
                  {t.colCount}: {timings.queue?.count ?? 0}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="pickup-wait">
                <span className="kr-kpi-label">{t.kpiPickupWait}</span>
                <span className="kr-kpi-val">{formatDuration(timings.pickup?.avg)}</span>
                <span className="kr-kpi-sub">
                  {t.colCount}: {timings.pickup?.count ?? 0}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="on-time">
                <span className="kr-kpi-label">{t.kpiOnTime}</span>
                <span className={`kr-kpi-val ${(summary.late || 0) > 0 ? '' : 'kr-kpi-val--ok'}`}>
                  {formatPct(summary.on_time_pct)}
                </span>
                <span className={`kr-kpi-sub ${(summary.late || 0) > 0 ? 'kr-kpi-sub--late' : ''}`}>
                  {t.kpiLateCount(summary.late ?? 0)} · {t.kpiLateRule(report.late_minutes)}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="cancelled">
                <span className="kr-kpi-label">{t.kpiCancelledPct}</span>
                <span className="kr-kpi-val">{formatPct(summary.cancel_pct)}</span>
                <span className="kr-kpi-sub">
                  {summary.cancelled ?? 0} / {summary.orders ?? 0}
                </span>
              </div>

              <div className="kr-kpi-card" data-kpi="recalls-undos">
                <span className="kr-kpi-label">{t.kpiRecallsUndos}</span>
                <span className="kr-kpi-val">
                  {summary.recalls ?? 0} / {summary.undos ?? 0}
                </span>
                {report.events_since && (
                  <span className="kr-kpi-sub">{t.kpiCountedSince(formatLocalDateTime(report.events_since, lang, tz))}</span>
                )}
              </div>

              <div className="kr-kpi-card" data-kpi="busiest-hour">
                <span className="kr-kpi-label">{t.kpiBusiestHour}</span>
                <span className="kr-kpi-val" dir="ltr" style={{ fontSize: '20px' }}>
                  {formatHourRange(summary.busiest_hour)}
                </span>
              </div>
            </div>

            {/* Charts */}
            {renderAllCharts(false)}

            {/* Timing stages table */}
            <div className="kr-card">
              <h3 className="kr-card-title">{t.tableTimings}</h3>
              <div className="kr-table-wrap">
                <table className="kr-table">
                  <thead>
                    <tr>
                      <th>{t.colStage}</th>
                      <th>{t.colCount}</th>
                      <th>{t.colAvg}</th>
                      <th>{t.colMedian}</th>
                      <th>{t.colP90}</th>
                      <th>{t.colFastest}</th>
                      <th>{t.colSlowest}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timingStageRows.map((row) => (
                      <tr key={row.key}>
                        <td><strong>{row.label}</strong></td>
                        <td className="kr-table-num">{row.data.count ?? 0}</td>
                        <td className="kr-table-num">{row.data.count ? formatDuration(row.data.avg) : '-'}</td>
                        <td className="kr-table-num">{row.data.count ? formatDuration(row.data.median) : '-'}</td>
                        <td className="kr-table-num">{row.data.count ? formatDuration(row.data.p90) : '-'}</td>
                        <td className="kr-table-num">{row.data.count ? formatDuration(row.data.min) : '-'}</td>
                        <td className="kr-table-num">{row.data.count ? formatDuration(row.data.max) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Breakdown tables grid */}
            <div className="kr-tables-grid">
              {/* By source */}
              <div className="kr-card">
                <h3 className="kr-card-title">{t.tableBySource}</h3>
                <div className="kr-table-wrap">
                  <table className="kr-table">
                    <thead>
                      <tr>
                        <th>{t.colSource}</th>
                        <th>{t.colOrders}</th>
                        <th>{t.colAvgKitchen}</th>
                        <th>{t.colLate}</th>
                        <th>{t.colCancelled}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.by_source || []).length === 0 ? (
                        <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--kr-soft)' }}>{t.noData}</td></tr>
                      ) : (
                        (report.by_source || []).map((src) => (
                          <tr key={src.source}>
                            <td><span className={`kr-chip kr-chip--${src.source || 'manual'}`}>{t.sources[src.source] || src.source}</span></td>
                            <td className="kr-table-num">{src.orders ?? 0}</td>
                            <td className="kr-table-num">{formatDuration(src.avg_kitchen)}</td>
                            <td className="kr-table-num">{src.late ?? 0}</td>
                            <td className="kr-table-num">{src.cancelled ?? 0}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* By branch (only when viewing All branches) */}
              {showByBranch && (
                <div className="kr-card">
                  <h3 className="kr-card-title">{t.tableByBranch}</h3>
                  <div className="kr-table-wrap">
                    <table className="kr-table">
                      <thead>
                        <tr>
                          <th>{t.colBranch}</th>
                          <th>{t.colOrders}</th>
                          <th>{t.colAvgKitchen}</th>
                          <th>{t.colLate}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.by_branch || []).map((b, idx) => (
                          <tr key={b.branch_id || `br-${idx}`}>
                            <td>{isRTL ? b.name_ar || b.name_en || t.allBranches : b.name_en || b.name_ar || t.allBranches}</td>
                            <td className="kr-table-num">{b.orders ?? 0}</td>
                            <td className="kr-table-num">{formatDuration(b.avg_kitchen)}</td>
                            <td className="kr-table-num">{b.late ?? 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Stations */}
              <div className="kr-card">
                <h3 className="kr-card-title">{t.tableStations}</h3>
                <div className="kr-table-wrap">
                  <table className="kr-table">
                    <thead>
                      <tr>
                        <th>{t.colStation}</th>
                        <th>{t.colOrders}</th>
                        <th>{t.colAvgPrep}</th>
                        <th>{t.colAvgKitchen}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.by_station || []).length === 0 ? (
                        <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--kr-soft)' }}>{t.noData}</td></tr>
                      ) : (
                        (report.by_station || []).map((st, idx) => (
                          <tr key={st.device_id || `st-${idx}`}>
                            <td>{st.name || '-'}</td>
                            <td className="kr-table-num">{st.orders ?? 0}</td>
                            <td className="kr-table-num">{formatDuration(st.avg_prep)}</td>
                            <td className="kr-table-num">{formatDuration(st.avg_kitchen)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top items */}
              <div className="kr-card">
                <h3 className="kr-card-title">{t.tableTopItems}</h3>
                <div className="kr-table-wrap">
                  <table className="kr-table">
                    <thead>
                      <tr>
                        <th>{t.colItem}</th>
                        <th>{t.colQty}</th>
                        <th>{t.colOrders}</th>
                        <th>{t.colAvgKitchen}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.top_items || []).length === 0 ? (
                        <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--kr-soft)' }}>{t.noData}</td></tr>
                      ) : (
                        (report.top_items || []).map((it, idx) => (
                          <tr key={`${it.name}-${idx}`}>
                            <td>{isRTL ? it.name_ar || it.name : it.name || it.name_ar}</td>
                            <td className="kr-table-num">{it.qty ?? 0}</td>
                            <td className="kr-table-num">{it.orders ?? 0}</td>
                            <td className="kr-table-num">{formatDuration(it.avg_kitchen)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Slowest 10 orders */}
            <div className="kr-card">
              <h3 className="kr-card-title">{t.tableSlowest}</h3>
              <div className="kr-table-wrap">
                <table className="kr-table">
                  <thead>
                    <tr>
                      <th>{t.colOrderNum}</th>
                      <th>{t.colSource}</th>
                      <th>{t.colReceived}</th>
                      <th>{t.colWait}</th>
                      <th>{t.colCooking}</th>
                      <th>{t.colKitchen}</th>
                      <th>{t.colRecalls}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.slowest || []).length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--kr-soft)' }}>{t.noData}</td></tr>
                    ) : (
                      (report.slowest || []).map((o) => (
                        <tr key={o.id}>
                          <td><strong dir="ltr">#{o.order_number}</strong></td>
                          <td><span className={`kr-chip kr-chip--${o.source || 'manual'}`}>{t.sources[o.source] || o.source}</span></td>
                          <td className="kr-table-num">{formatLocalDateTime(o.created_at, lang, tz)}</td>
                          <td className="kr-table-num">{formatDuration(o.queue_s)}</td>
                          <td className="kr-table-num">{formatDuration(o.prep_s)}</td>
                          <td className="kr-table-num"><strong>{formatDuration(o.kitchen_s)}</strong></td>
                          <td className="kr-table-num">{o.recalls ?? 0}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Full Orders table (searchable, filterable, 50/page, expandable) */}
            <div className="kr-card" data-section="orders-table">
              <h3 className="kr-card-title">
                <span>{t.tableOrders} ({filteredOrders.length})</span>
              </h3>

              <div className="kr-order-filters">
                <input
                  type="search"
                  className="kr-input"
                  placeholder={t.searchOrderPlaceholder}
                  aria-label={t.searchOrderPlaceholder}
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
                <select
                  className="kr-select"
                  aria-label={t.colStatus}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">{t.allStatuses}</option>
                  {['pending', 'preparing', 'ready', 'delivered', 'cancelled'].map((st) => (
                    <option key={st} value={st}>{t.statuses[st]}</option>
                  ))}
                </select>
                <select
                  className="kr-select"
                  aria-label={t.colSource}
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                >
                  <option value="all">{t.allSources}</option>
                  {['pos', 'printer', 'manual', 'self'].map((src) => (
                    <option key={src} value={src}>{t.sources[src]}</option>
                  ))}
                </select>
                <label className="kr-checkbox-label">
                  <input
                    type="checkbox"
                    checked={lateOnly}
                    onChange={(e) => setLateOnly(e.target.checked)}
                  />
                  <span>{t.lateOnly}</span>
                </label>
              </div>

              <div className="kr-table-wrap">
                <table className="kr-table">
                  <thead>
                    <tr>
                      <th>{t.colOrderNum}</th>
                      <th>{t.colSource}</th>
                      <th>{t.colStatus}</th>
                      <th>{t.colBranch}</th>
                      <th>{t.colReceived}</th>
                      <th>{t.colStarted}</th>
                      <th>{t.colReady}</th>
                      <th>{t.colDoneOrCancelled}</th>
                      <th>{t.colWait}</th>
                      <th>{t.colCooking}</th>
                      <th>{t.colKitchen}</th>
                      <th>{t.colPickup}</th>
                      <th>{t.colItems}</th>
                      <th>{t.colRecalls}</th>
                      <th>{t.colLate}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedOrders.length === 0 ? (
                      <tr>
                        <td colSpan={15} style={{ textAlign: 'center', padding: '24px', color: 'var(--kr-soft)' }}>
                          {t.noMatchingOrders}
                        </td>
                      </tr>
                    ) : (
                      pagedOrders.map((o) => {
                        const expanded = !!expandedOrderIds[o.id];
                        const doneTime = o.status === 'cancelled' ? o.cancelled_at : o.delivered_at;
                        return (
                          <React.Fragment key={o.id}>
                            <tr
                              className="kr-table-row-clickable"
                              data-order-row={o.order_number}
                              aria-expanded={expanded}
                              onClick={() => toggleOrderExpand(o.id)}
                            >
                              <td><strong dir="ltr">#{o.order_number}</strong></td>
                              <td><span className={`kr-chip kr-chip--${o.source || 'manual'}`}>{t.sources[o.source] || o.source}</span></td>
                              <td><span className={`kr-chip kr-chip--${o.status || 'pending'}`}>{t.statuses[o.status] || o.status}</span></td>
                              <td>{o.branch || activeBranchLabel}</td>
                              <td className="kr-table-num">{formatLocalDateTime(o.created_at, lang, tz)}</td>
                              <td className="kr-table-num">{formatLocalDateTime(o.preparing_at, lang, tz)}</td>
                              <td className="kr-table-num">{formatLocalDateTime(o.ready_at, lang, tz)}</td>
                              <td className="kr-table-num">{formatLocalDateTime(doneTime, lang, tz)}</td>
                              <td className="kr-table-num">{formatDuration(o.queue_s)}</td>
                              <td className="kr-table-num">{formatDuration(o.prep_s)}</td>
                              <td className="kr-table-num"><strong>{formatDuration(o.kitchen_s)}</strong></td>
                              <td className="kr-table-num">{formatDuration(o.pickup_s)}</td>
                              <td style={{ maxWidth: '180px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {o.items || (o.has_receipt_text ? t.hasReceiptText : '-')}
                              </td>
                              <td className="kr-table-num">{o.recalls ?? 0}</td>
                              <td>
                                {o.late ? <span className="kr-chip kr-chip--late">{t.lateBadge}</span> : '-'}
                              </td>
                            </tr>
                            {expanded && (
                              <tr data-order-expanded={o.order_number}>
                                <td colSpan={15} className="kr-expanded-cell">
                                  <div className="kr-expanded-grid">
                                    <div>
                                      <div className="kr-expanded-label">{t.colItems} ({o.items_count ?? 0})</div>
                                      <div>{o.items || (o.has_receipt_text ? t.hasReceiptText : '-')}</div>
                                    </div>
                                    <div>
                                      <div className="kr-expanded-label">{t.colNote}</div>
                                      <div>{o.note || '-'}</div>
                                    </div>
                                    <div>
                                      <div className="kr-expanded-label">{t.colTotal} / {t.colUndos}</div>
                                      <div>{formatDuration(o.total_s)} / {o.undos ?? 0}</div>
                                    </div>
                                    {o.cancelled_reason && (
                                      <div>
                                        <div className="kr-expanded-label">{t.colCancelReason}</div>
                                        <div>{o.cancelled_reason}</div>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {filteredOrders.length > 0 && (
                <div className="kr-pagination">
                  <span>
                    {t.showingCount(
                      pageStart + 1,
                      Math.min(pageStart + PAGE_SIZE, filteredOrders.length),
                      filteredOrders.length
                    )}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      className="kr-btn"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      {t.prevPage}
                    </button>
                    <span>{t.pageOf(safePage, totalPages)}</span>
                    <button
                      type="button"
                      className="kr-btn"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      {t.nextPage}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ==================== PRINT DOCUMENT (PDF data OR PDF charts) ==================== */}
      {report && printMode && (
        <div className="kr-print-doc" dir={isRTL ? 'rtl' : 'ltr'} data-print-mode={printMode}>
          {renderPrintHeader()}

          {report.orders_truncated && (
            <div className="kr-alert kr-alert--warn" style={{ marginBottom: '10px', fontSize: '10px', padding: '6px 10px' }}>
              {t.truncatedNote}
            </div>
          )}

          {renderPrintKpis()}

          {printMode === 'data' && (
            <>
              {/* Timing stages */}
              <div className="kr-print-section">
                <h3 className="kr-print-section-title">{t.tableTimings}</h3>
                <table className="kr-print-table">
                  <thead>
                    <tr>
                      <th>{t.colStage}</th>
                      <th>{t.colCount}</th>
                      <th>{t.colAvg}</th>
                      <th>{t.colMedian}</th>
                      <th>{t.colP90}</th>
                      <th>{t.colFastest}</th>
                      <th>{t.colSlowest}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timingStageRows.map((row) => (
                      <tr key={row.key}>
                        <td><strong>{row.label}</strong></td>
                        <td>{row.data.count ?? 0}</td>
                        <td>{row.data.count ? formatDuration(row.data.avg) : '-'}</td>
                        <td>{row.data.count ? formatDuration(row.data.median) : '-'}</td>
                        <td>{row.data.count ? formatDuration(row.data.p90) : '-'}</td>
                        <td>{row.data.count ? formatDuration(row.data.min) : '-'}</td>
                        <td>{row.data.count ? formatDuration(row.data.max) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* By source, branch, stations, top items */}
              <div className="kr-print-two-col">
                <div>
                  <h3 className="kr-print-section-title">{t.tableBySource}</h3>
                  <table className="kr-print-table">
                    <thead>
                      <tr>
                        <th>{t.colSource}</th>
                        <th>{t.colOrders}</th>
                        <th>{t.colAvgKitchen}</th>
                        <th>{t.colLate}</th>
                        <th>{t.colCancelled}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.by_source || []).map((src) => (
                        <tr key={src.source}>
                          <td>{t.sources[src.source] || src.source}</td>
                          <td>{src.orders ?? 0}</td>
                          <td>{formatDuration(src.avg_kitchen)}</td>
                          <td>{src.late ?? 0}</td>
                          <td>{src.cancelled ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {showByBranch && (
                  <div>
                    <h3 className="kr-print-section-title">{t.tableByBranch}</h3>
                    <table className="kr-print-table">
                      <thead>
                        <tr>
                          <th>{t.colBranch}</th>
                          <th>{t.colOrders}</th>
                          <th>{t.colAvgKitchen}</th>
                          <th>{t.colLate}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.by_branch || []).map((b, idx) => (
                          <tr key={b.branch_id || idx}>
                            <td>{isRTL ? b.name_ar || b.name_en || t.allBranches : b.name_en || b.name_ar || t.allBranches}</td>
                            <td>{b.orders ?? 0}</td>
                            <td>{formatDuration(b.avg_kitchen)}</td>
                            <td>{b.late ?? 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {hasStations && (
                  <div>
                    <h3 className="kr-print-section-title">{t.tableStations}</h3>
                    <table className="kr-print-table">
                      <thead>
                        <tr>
                          <th>{t.colStation}</th>
                          <th>{t.colOrders}</th>
                          <th>{t.colAvgPrep}</th>
                          <th>{t.colAvgKitchen}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.by_station || []).map((st, idx) => (
                          <tr key={st.device_id || idx}>
                            <td>{st.name || '-'}</td>
                            <td>{st.orders ?? 0}</td>
                            <td>{formatDuration(st.avg_prep)}</td>
                            <td>{formatDuration(st.avg_kitchen)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {(report.top_items || []).length > 0 && (
                  <div>
                    <h3 className="kr-print-section-title">{t.tableTopItems}</h3>
                    <table className="kr-print-table">
                      <thead>
                        <tr>
                          <th>{t.colItem}</th>
                          <th>{t.colQty}</th>
                          <th>{t.colOrders}</th>
                          <th>{t.colAvgKitchen}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.top_items || []).map((it, idx) => (
                          <tr key={`${it.name}-${idx}`}>
                            <td>{isRTL ? it.name_ar || it.name : it.name || it.name_ar}</td>
                            <td>{it.qty ?? 0}</td>
                            <td>{it.orders ?? 0}</td>
                            <td>{formatDuration(it.avg_kitchen)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Full orders table (repeating thead across pages, unbreakable tr) */}
              <div className="kr-print-section">
                <h3 className="kr-print-section-title">{t.tableOrders} ({(report.orders || []).length})</h3>
                <table className="kr-print-table">
                  <thead>
                    <tr>
                      <th>{t.colOrderNum}</th>
                      <th>{t.colSource}</th>
                      <th>{t.colStatus}</th>
                      <th>{t.colBranch}</th>
                      <th>{t.colReceived}</th>
                      <th>{t.colStarted}</th>
                      <th>{t.colReady}</th>
                      <th>{t.colDoneOrCancelled}</th>
                      <th>{t.colWait}</th>
                      <th>{t.colCooking}</th>
                      <th>{t.colKitchen}</th>
                      <th>{t.colPickup}</th>
                      <th>{t.colItems}</th>
                      <th>{t.colRecalls}</th>
                      <th>{t.colLate}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.orders || []).map((o) => {
                      const doneTime = o.status === 'cancelled' ? o.cancelled_at : o.delivered_at;
                      return (
                        <tr key={o.id}>
                          <td><strong dir="ltr">#{o.order_number}</strong></td>
                          <td>{t.sources[o.source] || o.source}</td>
                          <td>{t.statuses[o.status] || o.status}</td>
                          <td>{o.branch || activeBranchLabel}</td>
                          <td>{formatLocalDateTime(o.created_at, lang, tz)}</td>
                          <td>{formatLocalDateTime(o.preparing_at, lang, tz)}</td>
                          <td>{formatLocalDateTime(o.ready_at, lang, tz)}</td>
                          <td>{formatLocalDateTime(doneTime, lang, tz)}</td>
                          <td>{formatDuration(o.queue_s)}</td>
                          <td>{formatDuration(o.prep_s)}</td>
                          <td><strong>{formatDuration(o.kitchen_s)}</strong></td>
                          <td>{formatDuration(o.pickup_s)}</td>
                          <td>{o.items || (o.has_receipt_text ? t.hasReceiptText : '-')}</td>
                          <td>{o.recalls ?? 0}</td>
                          <td>{o.late ? t.yes : t.no}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {printMode === 'charts' && renderAllCharts(true)}

          <div className="kr-print-footer">
            <span>{t.printFooter(report.from, report.to)}</span>
            <span>{companyName}</span>
          </div>
        </div>
      )}
    </div>
  );
}
