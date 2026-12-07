import {
  KR_TEXT,
  formatHourRange,
  formatLocalDateTime,
  secToMinutes,
} from './kitchenReportUtils.js';

// Converts an ISO timestamp into a JS Date whose UTC components equal the wall-clock
// local date/time in `tz`, so Excel displays the exact local time as a real Excel date-time.
function toExcelLocalDate(iso, tz) {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
    const hour = parts.hour === '24' ? 0 : Number(parts.hour);
    return new Date(
      Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        hour,
        Number(parts.minute),
        Number(parts.second)
      )
    );
  } catch {
    return null;
  }
}

function colLetter(n) {
  let s = '';
  let x = n;
  while (x > 0) {
    const mod = (x - 1) % 26;
    s = String.fromCharCode(65 + mod) + s;
    x = Math.floor((x - mod) / 26);
  }
  return s;
}

function styleTableSheet(ws, headerRowIdx, colWidths, isRtl) {
  ws.views = [{ state: 'frozen', ySplit: headerRowIdx, rightToLeft: Boolean(isRtl) }];
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.font = { bold: true, size: 11 };
  headerRow.alignment = { vertical: 'middle', horizontal: isRtl ? 'right' : 'left' };
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF3F4F6' },
    };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    };
  });

  if (ws.columnCount > 0 && ws.rowCount >= headerRowIdx) {
    ws.autoFilter = {
      from: `A${headerRowIdx}`,
      to: `${colLetter(ws.columnCount)}${Math.max(headerRowIdx, ws.rowCount)}`,
    };
  }

  colWidths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });
}

export async function exportKitchenReportExcel(report, lang = 'en') {
  const ExcelJSMod = await import('exceljs');
  const ExcelJS = ExcelJSMod.default ?? ExcelJSMod;
  const t = KR_TEXT[lang] || KR_TEXT.en;
  const isRtl = lang === 'ar';
  const tz = report.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh';

  const wb = new ExcelJS.Workbook();
  wb.creator = 'QriousQR';
  wb.created = new Date();

  const companyName = isRtl
    ? report.company?.name_ar || report.company?.name_en || 'QriousQR'
    : report.company?.name_en || report.company?.name_ar || 'QriousQR';
  const branchLabel = report.branch
    ? (isRtl ? report.branch.name_ar || report.branch.name_en : report.branch.name_en || report.branch.name_ar)
    : t.allBranches;

  const s = report.summary || {};
  const tm = report.timings || {};

  // ---------------- 1. Summary ----------------
  const wsSummary = wb.addWorksheet(t.sheets.summary);
  wsSummary.views = [{ state: 'frozen', ySplit: 1, rightToLeft: isRtl }];

  wsSummary.addRow([t.title, companyName]);
  wsSummary.getRow(1).font = { bold: true, size: 14 };
  wsSummary.addRow([t.branch, branchLabel]);
  wsSummary.addRow([t.periodLabel, `${report.from} - ${report.to}`]);
  wsSummary.addRow([t.timezoneLabel, tz]);
  wsSummary.addRow([t.lateThresholdLabel, `${report.late_minutes} ${t.minutesShort}`]);
  wsSummary.addRow([t.generatedAt, formatLocalDateTime(report.generated_at, lang, tz)]);
  if (report.events_since) {
    wsSummary.addRow([t.kpiRecallsUndos, t.kpiCountedSince(formatLocalDateTime(report.events_since, lang, tz))]);
  }
  if (report.orders_truncated) {
    wsSummary.addRow([t.colNote, t.truncatedNote]);
  }
  if ((s.ready_without_start || 0) > 0) {
    wsSummary.addRow([t.colNote, t.readyWithoutStartNote(s.ready_without_start)]);
  }

  wsSummary.addRow([]);
  const kpiHeaderRow = wsSummary.addRow([t.colStage, t.colCount]);
  kpiHeaderRow.font = { bold: true };
  kpiHeaderRow.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
  });

  const kpiRows = [
    [t.kpiOrders, s.orders ?? 0],
    [t.kpiReady, s.ready ?? 0],
    [t.kpiDelivered, s.delivered ?? 0],
    [t.kpiCancelled, s.cancelled ?? 0],
    [t.kpiOpen, s.open ?? 0],
    [t.kpiOnTime, s.on_time_pct !== null && s.on_time_pct !== undefined ? `${s.on_time_pct}%` : '-'],
    [t.colLate, s.late ?? 0],
    [t.kpiCancelledPct, s.cancel_pct !== null && s.cancel_pct !== undefined ? `${s.cancel_pct}%` : '-'],
    [t.colRecalls, s.recalls ?? 0],
    [t.colUndos, s.undos ?? 0],
    [t.kpiBusiestHour, formatHourRange(s.busiest_hour)],
  ];
  kpiRows.forEach((r) => wsSummary.addRow(r));

  wsSummary.addRow([]);
  const timingHeaderIdx = wsSummary.rowCount + 1;
  const timingHeader = wsSummary.addRow([
    `${t.tableTimings} (${t.minutesShort})`,
    t.colCount,
    t.colAvg,
    t.colMedian,
    t.colP90,
    t.colFastest,
    t.colSlowest,
  ]);
  timingHeader.font = { bold: true };
  timingHeader.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
  });

  const stageDefs = [
    ['queue', t.stageQueue],
    ['prep', t.stagePrep],
    ['kitchen', t.stageKitchen],
    ['pickup', t.stagePickup],
    ['total', t.stageTotal],
  ];
  stageDefs.forEach(([key, label]) => {
    const st = tm[key] || {};
    const row = wsSummary.addRow([
      label,
      st.count ?? 0,
      secToMinutes(st.avg),
      secToMinutes(st.median),
      secToMinutes(st.p90),
      secToMinutes(st.min),
      secToMinutes(st.max),
    ]);
    for (let c = 3; c <= 7; c++) {
      if (typeof row.getCell(c).value === 'number') {
        row.getCell(c).numFmt = '0.00';
      }
    }
  });
  wsSummary.getRow(timingHeaderIdx).height = 22;
  [38, 16, 14, 14, 14, 14, 14].forEach((w, idx) => {
    wsSummary.getColumn(idx + 1).width = w;
  });

  // ---------------- 2. Orders ----------------
  const wsOrders = wb.addWorksheet(t.sheets.orders);
  let ordersHeaderIdx = 1;
  if (report.orders_truncated) {
    wsOrders.addRow([t.truncatedNote]);
    wsOrders.getRow(1).font = { bold: true, color: { argb: 'FFB45309' } };
    ordersHeaderIdx = 2;
  }

  wsOrders.addRow([
    t.colOrderNum,
    t.colSource,
    t.colStatus,
    t.colBranch,
    t.colReceived,
    t.colStarted,
    t.colReady,
    t.kpiDelivered,
    t.kpiCancelled,
    t.colCancelReason,
    `${t.colWait} (${t.minutesShort})`,
    `${t.colCooking} (${t.minutesShort})`,
    `${t.colKitchen} (${t.minutesShort})`,
    `${t.colPickup} (${t.minutesShort})`,
    `${t.colTotal} (${t.minutesShort})`,
    t.colLate,
    t.colRecalls,
    t.colUndos,
    t.colItems,
    t.colNote,
  ]);

  const dateCols = [5, 6, 7, 8, 9];
  const minCols = [11, 12, 13, 14, 15];

  (report.orders || []).forEach((o) => {
    const row = wsOrders.addRow([
      o.order_number,
      t.sources[o.source] || o.source || '-',
      t.statuses[o.status] || o.status || '-',
      o.branch || branchLabel,
      toExcelLocalDate(o.created_at, tz),
      toExcelLocalDate(o.preparing_at, tz),
      toExcelLocalDate(o.ready_at, tz),
      toExcelLocalDate(o.delivered_at, tz),
      toExcelLocalDate(o.cancelled_at, tz),
      o.cancelled_reason || '',
      secToMinutes(o.queue_s),
      secToMinutes(o.prep_s),
      secToMinutes(o.kitchen_s),
      secToMinutes(o.pickup_s),
      secToMinutes(o.total_s),
      o.late ? t.yes : t.no,
      o.recalls ?? 0,
      o.undos ?? 0,
      o.items || (o.has_receipt_text ? t.hasReceiptText : ''),
      o.note || '',
    ]);
    dateCols.forEach((c) => {
      if (row.getCell(c).value instanceof Date) {
        row.getCell(c).numFmt = 'yyyy-mm-dd hh:mm:ss';
      }
    });
    minCols.forEach((c) => {
      if (typeof row.getCell(c).value === 'number') {
        row.getCell(c).numFmt = '0.00';
      }
    });
  });

  styleTableSheet(
    wsOrders,
    ordersHeaderIdx,
    [14, 12, 14, 18, 20, 20, 20, 20, 20, 22, 13, 14, 14, 13, 13, 10, 10, 10, 34, 24],
    isRtl
  );

  // ---------------- 3. By hour ----------------
  const wsHour = wb.addWorksheet(t.sheets.byHour);
  wsHour.addRow([
    t.kpiBusiestHour,
    t.colOrders,
    `${t.colAvgKitchen} (${t.minutesShort})`,
    t.colLate,
  ]);
  (report.by_hour || []).forEach((h) => {
    const row = wsHour.addRow([
      formatHourRange(h.hour),
      h.orders ?? 0,
      secToMinutes(h.avg_kitchen),
      h.late ?? 0,
    ]);
    if (typeof row.getCell(3).value === 'number') row.getCell(3).numFmt = '0.00';
  });
  styleTableSheet(wsHour, 1, [18, 12, 18, 12], isRtl);

  // ---------------- 4. By day ----------------
  const wsDay = wb.addWorksheet(t.sheets.byDay);
  wsDay.addRow([
    t.periodLabel,
    t.colOrders,
    t.kpiReady,
    t.colCancelled,
    t.colLate,
    `${t.colAvgKitchen} (${t.minutesShort})`,
    `${t.colAvgPrep} (${t.minutesShort})`,
  ]);
  (report.by_day || []).forEach((d) => {
    const row = wsDay.addRow([
      d.date,
      d.orders ?? 0,
      d.ready ?? 0,
      d.cancelled ?? 0,
      d.late ?? 0,
      secToMinutes(d.avg_kitchen),
      secToMinutes(d.avg_prep),
    ]);
    if (typeof row.getCell(6).value === 'number') row.getCell(6).numFmt = '0.00';
    if (typeof row.getCell(7).value === 'number') row.getCell(7).numFmt = '0.00';
  });
  styleTableSheet(wsDay, 1, [16, 12, 12, 12, 12, 18, 18], isRtl);

  // ---------------- 5. By source ----------------
  const wsSource = wb.addWorksheet(t.sheets.bySource);
  wsSource.addRow([
    t.colSource,
    t.colOrders,
    `${t.colAvgKitchen} (${t.minutesShort})`,
    t.colLate,
    t.colCancelled,
  ]);
  (report.by_source || []).forEach((src) => {
    const row = wsSource.addRow([
      t.sources[src.source] || src.source,
      src.orders ?? 0,
      secToMinutes(src.avg_kitchen),
      src.late ?? 0,
      src.cancelled ?? 0,
    ]);
    if (typeof row.getCell(3).value === 'number') row.getCell(3).numFmt = '0.00';
  });
  styleTableSheet(wsSource, 1, [16, 12, 18, 12, 12], isRtl);

  // ---------------- 6. By branch ----------------
  const wsBranch = wb.addWorksheet(t.sheets.byBranch);
  wsBranch.addRow([
    t.colBranch,
    t.colOrders,
    `${t.colAvgKitchen} (${t.minutesShort})`,
    t.colLate,
  ]);
  (report.by_branch || []).forEach((b) => {
    const bName = isRtl ? b.name_ar || b.name_en : b.name_en || b.name_ar;
    const row = wsBranch.addRow([
      bName || t.allBranches,
      b.orders ?? 0,
      secToMinutes(b.avg_kitchen),
      b.late ?? 0,
    ]);
    if (typeof row.getCell(3).value === 'number') row.getCell(3).numFmt = '0.00';
  });
  styleTableSheet(wsBranch, 1, [24, 12, 18, 12], isRtl);

  // ---------------- 7. Stations ----------------
  const wsStations = wb.addWorksheet(t.sheets.stations);
  wsStations.addRow([
    t.colStation,
    t.colOrders,
    `${t.colAvgPrep} (${t.minutesShort})`,
    `${t.colAvgKitchen} (${t.minutesShort})`,
  ]);
  (report.by_station || []).forEach((st) => {
    const row = wsStations.addRow([
      st.name || '-',
      st.orders ?? 0,
      secToMinutes(st.avg_prep),
      secToMinutes(st.avg_kitchen),
    ]);
    if (typeof row.getCell(3).value === 'number') row.getCell(3).numFmt = '0.00';
    if (typeof row.getCell(4).value === 'number') row.getCell(4).numFmt = '0.00';
  });
  styleTableSheet(wsStations, 1, [24, 12, 18, 18], isRtl);

  // ---------------- 8. Top items ----------------
  const wsItems = wb.addWorksheet(t.sheets.topItems);
  wsItems.addRow([
    t.colItem,
    t.colQty,
    t.colOrders,
    `${t.colAvgKitchen} (${t.minutesShort})`,
  ]);
  (report.top_items || []).forEach((it) => {
    const name = isRtl ? it.name_ar || it.name : it.name || it.name_ar;
    const row = wsItems.addRow([
      name || '-',
      it.qty ?? 0,
      it.orders ?? 0,
      secToMinutes(it.avg_kitchen),
    ]);
    if (typeof row.getCell(4).value === 'number') row.getCell(4).numFmt = '0.00';
  });
  styleTableSheet(wsItems, 1, [30, 12, 12, 18], isRtl);

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kitchen-report_${report.from}_${report.to}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
