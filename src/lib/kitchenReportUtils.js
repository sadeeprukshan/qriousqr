// Formatting, date presets, and EN/AR copy for the Kitchen report (KDS analytics).

export function toLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPresetRange(preset) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === 'today') {
    const s = toLocalIsoDate(today);
    return { from: s, to: s };
  }
  if (preset === 'yesterday') {
    const yest = new Date(today);
    yest.setDate(yest.getDate() - 1);
    const s = toLocalIsoDate(yest);
    return { from: s, to: s };
  }
  if (preset === '30d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { from: toLocalIsoDate(start), to: toLocalIsoDate(today) };
  }
  if (preset === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: toLocalIsoDate(start), to: toLocalIsoDate(today) };
  }
  // Default: Last 7 days
  const start = new Date(today);
  start.setDate(start.getDate() - 6);
  return { from: toLocalIsoDate(start), to: toLocalIsoDate(today) };
}

export function countRangeDays(fromStr, toStr) {
  if (!fromStr || !toStr) return 0;
  const f = new Date(`${fromStr}T00:00:00`);
  const t = new Date(`${toStr}T00:00:00`);
  if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) return 0;
  return Math.round((t.getTime() - f.getTime()) / 86400000) + 1;
}

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) return '-';
  const total = Math.max(0, Math.round(Number(seconds)));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs >= 1) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function secToMinutes(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) return null;
  return Math.round((Number(seconds) / 60) * 100) / 100;
}

export function formatMinutes(seconds) {
  const m = secToMinutes(seconds);
  if (m === null) return '-';
  return `${m.toFixed(1)}`;
}

export function formatPct(pct) {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return '-';
  const n = Number(pct);
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
}

export function formatHourRange(hour) {
  if (hour === null || hour === undefined || Number.isNaN(Number(hour))) return '-';
  const h = Number(hour);
  const next = (h + 1) % 24;
  return `${String(h).padStart(2, '0')}:00 - ${String(next).padStart(2, '0')}:00`;
}

export function formatLocalDateTime(iso, lang = 'en', tz = null) {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    const opts = {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    };
    if (tz) opts.timeZone = tz;
    return d.toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB', opts);
  } catch {
    return '-';
  }
}

export function formatShortDate(dateStr, lang = 'en') {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return String(dateStr);
  }
}

export const KR_TEXT = {
  en: {
    title: 'Kitchen report',
    presetToday: 'Today',
    presetYesterday: 'Yesterday',
    preset7d: 'Last 7 days',
    preset30d: 'Last 30 days',
    presetMonth: 'This month',
    presetCustom: 'Custom',
    from: 'From',
    to: 'To',
    apply: 'Apply',
    allBranches: 'All branches',
    branch: 'Branch',
    lateAfter: 'Late after (min)',
    timezoneLabel: 'Timezone',
    exportExcel: 'Excel',
    exportPdfData: 'PDF (data)',
    exportPdfCharts: 'PDF (charts)',
    exporting: 'Exporting...',
    printHint: 'Choose "Save as PDF" in the print dialog.',
    langSwitch: 'العربية',
    errRangeMax: 'Date range cannot exceed 366 days.',
    errRangeOrder: 'Start date must be on or before end date.',
    errNotAuthorized: 'Only owners and managers can view the Kitchen report.',
    errLoad: 'Could not load the kitchen report. Please try again.',
    loading: 'Loading kitchen report...',
    emptyTitle: 'No orders in this period',
    emptyDesc: 'Try choosing a wider date range or switching branches.',
    kpiOrders: 'Orders',
    kpiReady: 'Ready',
    kpiDelivered: 'Picked up',
    kpiCancelled: 'Cancelled',
    kpiOpen: 'Open',
    kpiKitchenTime: 'Kitchen time',
    kpiMedian: 'Median',
    kpiP90: '90th pct',
    kpiCookingTime: 'Cooking time',
    kpiWaitBeforeStart: 'Wait before start',
    kpiPickupWait: 'Pickup wait',
    kpiOnTime: 'On time',
    kpiLateCount: (n) => `${n} late`,
    kpiLateRule: (n) => `Late = over ${n} min`,
    kpiCancelledPct: 'Cancelled',
    kpiRecallsUndos: 'Recalls / Undos',
    kpiCountedSince: (d) => `Counted since ${d}`,
    kpiBusiestHour: 'Busiest hour',
    readyWithoutStartNote: (n) =>
      `${n} orders were marked Ready without Start; they count in kitchen time but not in cooking or wait times.`,
    truncatedNote: 'Showing the first 5,000 orders; narrow the dates for the full list.',
    chartsHeading: 'Charts & trends',
    chartOrdersByHour: 'Orders by hour',
    chartAvgKitchenByHour: 'Average kitchen time by hour (min)',
    chartOrdersByDay: 'Orders per day',
    chartAvgKitchenByDay: 'Average kitchen time per day (min)',
    chartKitchenBuckets: 'Kitchen time distribution (min)',
    chartOrdersBySource: 'Orders by source',
    chartOrdersByWeekday: 'Orders by weekday',
    chartStations: 'Kitchen stations',
    legendOnTime: 'On time',
    legendLate: 'Late',
    unitMin: 'min',
    unitOrders: 'orders',
    tableTimings: 'Timing stages',
    tableBySource: 'By source',
    tableByBranch: 'By branch',
    tableStations: 'Kitchen stations',
    tableTopItems: 'Top items',
    tableSlowest: 'Slowest 10 orders',
    tableOrders: 'Orders',
    colStage: 'Stage',
    colCount: 'Count',
    colAvg: 'Average',
    colMedian: 'Median',
    colP90: '90%',
    colFastest: 'Fastest',
    colSlowest: 'Slowest',
    colSource: 'Source',
    colOrders: 'Orders',
    colAvgKitchen: 'Avg kitchen',
    colAvgPrep: 'Avg cooking',
    colLate: 'Late',
    colCancelled: 'Cancelled',
    colBranch: 'Branch',
    colStation: 'Station',
    colItem: 'Item',
    colQty: 'Qty',
    colOrderNum: 'Order #',
    colStatus: 'Status',
    colReceived: 'Received',
    colStarted: 'Started',
    colReady: 'Ready',
    colDoneOrCancelled: 'Picked up / Cancelled',
    colWait: 'Wait',
    colCooking: 'Cooking',
    colKitchen: 'Kitchen',
    colPickup: 'Pickup',
    colTotal: 'Total',
    colItems: 'Items',
    colRecalls: 'Recalls',
    colUndos: 'Undos',
    colNote: 'Note',
    colCancelReason: 'Cancel reason',
    stageQueue: 'Wait before start (received -> Start)',
    stagePrep: 'Cooking time (Start -> Ready)',
    stageKitchen: 'Kitchen time (received -> Ready)',
    stagePickup: 'Pickup wait (Ready -> picked up)',
    stageTotal: 'Total time (received -> picked up)',
    searchOrderPlaceholder: 'Search order #...',
    allStatuses: 'All statuses',
    allSources: 'All sources',
    lateOnly: 'Late only',
    lateBadge: 'LATE',
    yes: 'Yes',
    no: 'No',
    prevPage: 'Previous',
    nextPage: 'Next',
    pageOf: (p, total) => `Page ${p} of ${total}`,
    showingCount: (from, to, total) => `Showing ${from}-${to} of ${total}`,
    noMatchingOrders: 'No orders match these filters.',
    noData: 'No data',
    hasReceiptText: 'Printer receipt text attached',
    printFooter: (from, to) => `QriousQR - Kitchen report - ${from} to ${to}`,
    generatedAt: 'Generated',
    periodLabel: 'Period',
    lateThresholdLabel: 'Late threshold',
    minutesShort: 'min',
    sources: {
      pos: 'POS',
      printer: 'Printer',
      manual: 'Staff',
      self: 'Self',
    },
    statuses: {
      pending: 'Pending',
      preparing: 'Preparing',
      ready: 'Ready',
      delivered: 'Picked up',
      cancelled: 'Cancelled',
    },
    weekdays: {
      1: 'Mon',
      2: 'Tue',
      3: 'Wed',
      4: 'Thu',
      5: 'Fri',
      6: 'Sat',
      7: 'Sun',
    },
    sheets: {
      summary: 'Summary',
      orders: 'Orders',
      byHour: 'By hour',
      byDay: 'By day',
      bySource: 'By source',
      byBranch: 'By branch',
      stations: 'Stations',
      topItems: 'Top items',
    },
  },
  ar: {
    title: 'تقرير المطبخ',
    presetToday: 'اليوم',
    presetYesterday: 'أمس',
    preset7d: 'آخر 7 أيام',
    preset30d: 'آخر 30 يوماً',
    presetMonth: 'هذا الشهر',
    presetCustom: 'مخصص',
    from: 'من',
    to: 'إلى',
    apply: 'تطبيق',
    allBranches: 'جميع الفروع',
    branch: 'الفرع',
    lateAfter: 'متأخر بعد (دقيقة)',
    timezoneLabel: 'المنطقة الزمنية',
    exportExcel: 'Excel',
    exportPdfData: 'PDF (بيانات)',
    exportPdfCharts: 'PDF (رسوم)',
    exporting: 'جاري التصدير...',
    printHint: 'اختر "حفظ بصيغة PDF" في نافذة الطباعة.',
    langSwitch: 'EN',
    errRangeMax: 'لا يمكن أن تتجاوز الفترة 366 يوماً.',
    errRangeOrder: 'يجب أن يكون تاريخ البداية قبل أو مساوياً لتاريخ النهاية.',
    errNotAuthorized: 'يمكن للمالكين والمديرين فقط عرض تقرير المطبخ.',
    errLoad: 'تعذر تحميل تقرير المطبخ. يرجى المحاولة مجدداً.',
    loading: 'جاري تحميل تقرير المطبخ...',
    emptyTitle: 'لا توجد طلبات في هذه الفترة',
    emptyDesc: 'جرّب اختيار فترة زمنية أوسع أو تغيير الفرع.',
    kpiOrders: 'الطلبات',
    kpiReady: 'جاهز',
    kpiDelivered: 'تم الاستلام',
    kpiCancelled: 'ملغى',
    kpiOpen: 'مفتوح',
    kpiKitchenTime: 'وقت المطبخ',
    kpiMedian: 'الوسيط',
    kpiP90: 'المئين 90',
    kpiCookingTime: 'وقت التحضير',
    kpiWaitBeforeStart: 'الانتظار قبل البدء',
    kpiPickupWait: 'انتظار الاستلام',
    kpiOnTime: 'في الوقت',
    kpiLateCount: (n) => `${n} متأخر`,
    kpiLateRule: (n) => `متأخر = أكثر من ${n} د`,
    kpiCancelledPct: 'نسبة الإلغاء',
    kpiRecallsUndos: 'الاسترجاع / التراجع',
    kpiCountedSince: (d) => `يُحسب منذ ${d}`,
    kpiBusiestHour: 'ساعة الذروة',
    readyWithoutStartNote: (n) =>
      `تم تحديد ${n} طلبات كجاهزة دون بدء التحضير؛ تُحتسب في وقت المطبخ ولكن ليس في وقت التحضير أو الانتظار.`,
    truncatedNote: 'عرض أول 5,000 طلب؛ ضيّق نطاق التاريخ للحصول على القائمة الكاملة.',
    chartsHeading: 'الرسوم البيانية والاتجاهات',
    chartOrdersByHour: 'الطلبات حسب الساعة',
    chartAvgKitchenByHour: 'متوسط وقت المطبخ حسب الساعة (دقيقة)',
    chartOrdersByDay: 'الطلبات في اليوم',
    chartAvgKitchenByDay: 'متوسط وقت المطبخ في اليوم (دقيقة)',
    chartKitchenBuckets: 'توزيع وقت المطبخ (دقيقة)',
    chartOrdersBySource: 'الطلبات حسب المصدر',
    chartOrdersByWeekday: 'الطلبات حسب يوم الأسبوع',
    chartStations: 'محطات المطبخ',
    legendOnTime: 'في الوقت',
    legendLate: 'متأخر',
    unitMin: 'د',
    unitOrders: 'طلبات',
    tableTimings: 'مراحل التوقيت',
    tableBySource: 'حسب المصدر',
    tableByBranch: 'حسب الفرع',
    tableStations: 'محطات المطبخ',
    tableTopItems: 'الأصناف الأكثر طلباً',
    tableSlowest: 'أبطأ 10 طلبات',
    tableOrders: 'الطلبات',
    colStage: 'المرحلة',
    colCount: 'العدد',
    colAvg: 'المتوسط',
    colMedian: 'الوسيط',
    colP90: '90%',
    colFastest: 'الأسرع',
    colSlowest: 'الأبطأ',
    colSource: 'المصدر',
    colOrders: 'الطلبات',
    colAvgKitchen: 'متوسط المطبخ',
    colAvgPrep: 'متوسط التحضير',
    colLate: 'متأخر',
    colCancelled: 'ملغى',
    colBranch: 'الفرع',
    colStation: 'المحطة',
    colItem: 'الصنف',
    colQty: 'الكمية',
    colOrderNum: 'رقم الطلب',
    colStatus: 'الحالة',
    colReceived: 'الاستلام',
    colStarted: 'البدء',
    colReady: 'جاهز',
    colDoneOrCancelled: 'تم الاستلام / الإلغاء',
    colWait: 'الانتظار',
    colCooking: 'التحضير',
    colKitchen: 'المطبخ',
    colPickup: 'الاستلام',
    colTotal: 'الإجمالي',
    colItems: 'الأصناف',
    colRecalls: 'الاسترجاع',
    colUndos: 'التراجع',
    colNote: 'ملاحظة',
    colCancelReason: 'سبب الإلغاء',
    stageQueue: 'الانتظار قبل البدء (استلام -> بدء)',
    stagePrep: 'وقت التحضير (بدء -> جاهز)',
    stageKitchen: 'وقت المطبخ (استلام -> جاهز)',
    stagePickup: 'انتظار الاستلام (جاهز -> تسليم)',
    stageTotal: 'الوقت الإجمالي (استلام -> تسليم)',
    searchOrderPlaceholder: 'ابحث برقم الطلب...',
    allStatuses: 'جميع الحالات',
    allSources: 'جميع المصادر',
    lateOnly: 'المتأخرة فقط',
    lateBadge: 'متأخر',
    yes: 'نعم',
    no: 'لا',
    prevPage: 'السابق',
    nextPage: 'التالي',
    pageOf: (p, total) => `صفحة ${p} من ${total}`,
    showingCount: (from, to, total) => `عرض ${from}-${to} من ${total}`,
    noMatchingOrders: 'لا توجد طلبات مطابقة للتصفية.',
    noData: 'لا توجد بيانات',
    hasReceiptText: 'يحتوي على نص إيصال طابعة',
    printFooter: (from, to) => `QriousQR - تقرير المطبخ - ${from} إلى ${to}`,
    generatedAt: 'تاريخ الإنشاء',
    periodLabel: 'الفترة',
    lateThresholdLabel: 'حد التأخير',
    minutesShort: 'دقيقة',
    sources: {
      pos: 'نقطة بيع',
      printer: 'طابعة',
      manual: 'موظف',
      self: 'ذاتي',
    },
    statuses: {
      pending: 'قيد الانتظار',
      preparing: 'قيد التحضير',
      ready: 'جاهز',
      delivered: 'تم الاستلام',
      cancelled: 'ملغى',
    },
    weekdays: {
      1: 'الإثنين',
      2: 'الثلاثاء',
      3: 'الأربعاء',
      4: 'الخميس',
      5: 'الجمعة',
      6: 'السبت',
      7: 'الأحد',
    },
    sheets: {
      summary: 'الملخص',
      orders: 'الطلبات',
      byHour: 'حسب الساعة',
      byDay: 'حسب اليوم',
      bySource: 'حسب المصدر',
      byBranch: 'حسب الفرع',
      stations: 'محطات المطبخ',
      topItems: 'الأصناف الأكثر طلباً',
    },
  },
};
