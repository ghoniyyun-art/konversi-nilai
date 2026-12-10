import type { CalendarDoc, CalendarEvent, MonthEffectiveRow } from '../types/sipar';

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES_ID[(m - 1) % 12]} ${y}`;
}

export function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const short = MONTH_NAMES_ID[(m - 1) % 12].slice(0, 3);
  return `${short} '${String(y).slice(2)}`;
}

export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDate(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isWorkday(date: Date, workdaysPerWeek: 5 | 6): boolean {
  const dow = date.getDay(); // 0 = Sun, 6 = Sat
  if (dow === 0) return false;
  if (workdaysPerWeek === 5 && dow === 6) return false;
  return true;
}

export function getEventsForDate(dateStr: string, events: CalendarEvent[]): CalendarEvent[] {
  return events.filter((ev) => dateStr >= ev.startDate && dateStr <= ev.endDate);
}

export function isDateEffective(
  date: Date,
  sem1Start: string,
  sem1End: string,
  sem2Start: string,
  sem2End: string,
  workdaysPerWeek: 5 | 6,
  events: CalendarEvent[]
): { inSemester: 1 | 2 | null; effective: boolean; events: CalendarEvent[] } {
  const ds = toDateStr(date);
  let inSemester: 1 | 2 | null = null;
  if (ds >= sem1Start && ds <= sem1End) inSemester = 1;
  else if (ds >= sem2Start && ds <= sem2End) inSemester = 2;

  const dayEvents = getEventsForDate(ds, events);
  if (!inSemester) return { inSemester: null, effective: false, events: dayEvents };
  if (!isWorkday(date, workdaysPerWeek)) return { inSemester, effective: false, events: dayEvents };

  const hasBlockingEvent = dayEvents.some((ev) => !ev.isEffective);
  return { inSemester, effective: !hasBlockingEvent, events: dayEvents };
}

export function computeEffectiveMonthRows(
  sem1Start: string,
  sem1End: string,
  sem2Start: string,
  sem2End: string,
  workdaysPerWeek: 5 | 6,
  events: CalendarEvent[],
  existingRows: MonthEffectiveRow[] = []
): MonthEffectiveRow[] {
  const start = parseDate(sem1Start);
  const end = parseDate(sem2End);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }

  const rows: MonthEffectiveRow[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);

  while (cursor <= endMonth) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Group days into calendar weeks (Mon..Sun rows or week 1..5 buckets by day-of-month / Mondays)
    let sem1Count = 0;
    let sem2Count = 0;
    let effectiveDays = 0;
    const notesSet = new Set<string>();

    // Determine week buckets (ISO-like weeks intersecting this month)
    const weekStats: Array<{ activeWorkdays: number; effectiveWorkdays: number }> = [];
    let currentWeekIdx = -1;
    let lastWeekStart = '';

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const ds = toDateStr(d);
      // Monday-based week identifier
      const mondayOffset = (d.getDay() + 6) % 7;
      const monday = new Date(year, month, day - mondayOffset);
      const mondayKey = toDateStr(monday);
      if (mondayKey !== lastWeekStart) {
        lastWeekStart = mondayKey;
        currentWeekIdx++;
        weekStats.push({ activeWorkdays: 0, effectiveWorkdays: 0 });
      }

      const info = isDateEffective(d, sem1Start, sem1End, sem2Start, sem2End, workdaysPerWeek, events);
      if (info.inSemester === 1) sem1Count++;
      if (info.inSemester === 2) sem2Count++;

      for (const ev of info.events) {
        notesSet.add(ev.title);
      }

      if (info.inSemester && isWorkday(d, workdaysPerWeek)) {
        weekStats[currentWeekIdx].activeWorkdays++;
        if (info.effective) {
          weekStats[currentWeekIdx].effectiveWorkdays++;
          effectiveDays++;
        }
      }
    }

    // Only count weeks that overlap the active semester
    const semester: 1 | 2 = sem1Count >= sem2Count ? 1 : 2;
    const activeWeeks = weekStats.filter((w) => w.activeWorkdays > 0);
    const totalWeeks = activeWeeks.length;
    // A week is considered effective if >= 3 effective workdays (or > half of its active workdays)
    let effectiveWeeks = 0;
    for (const w of activeWeeks) {
      if (w.effectiveWorkdays >= Math.ceil(w.activeWorkdays / 2)) {
        effectiveWeeks++;
      }
    }
    const ineffectiveWeeks = Math.max(0, totalWeeks - effectiveWeeks);

    const prev = existingRows.find((r) => r.monthKey === monthKey);
    if (prev?.manualOverride) {
      rows.push(prev);
    } else {
      rows.push({
        monthKey,
        monthLabel: formatMonthLabel(monthKey),
        semester,
        totalWeeks,
        ineffectiveWeeks,
        effectiveWeeks,
        effectiveDays,
        notes: Array.from(notesSet).slice(0, 3).join('; '),
        manualOverride: false,
      });
    }

    cursor.setMonth(cursor.getMonth() + 1);
  }

  return rows;
}

export interface PromesWeekSlot {
  key: string; // `${monthKey}-W${weekNum}`
  monthKey: string;
  monthLabel: string;
  weekNum: number; // 1..5
  isBlocked: boolean; // true if ineffective week
  reason?: string;
}

export function getPromesWeekGrid(calendar: CalendarDoc | undefined, semester: 1 | 2): {
  months: Array<{ monthKey: string; monthLabel: string; weeks: PromesWeekSlot[] }>;
  totalEffectiveWeeks: number;
} {
  if (!calendar) {
    const defaultMonths = semester === 1
      ? ['2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12']
      : ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];

    return {
      months: defaultMonths.map((mk) => ({
        monthKey: mk,
        monthLabel: formatMonthLabel(mk),
        weeks: [1, 2, 3, 4, 5].map((w) => ({
          key: `${mk}-W${w}`,
          monthKey: mk,
          monthLabel: formatMonthLabel(mk),
          weekNum: w,
          isBlocked: w === 5,
        })),
      })),
      totalEffectiveWeeks: 18,
    };
  }

  const semRows = calendar.monthRows.filter((r) => r.semester === semester);
  let totalEffectiveWeeks = 0;

  const months = semRows.map((row) => {
    totalEffectiveWeeks += row.effectiveWeeks;
    const [y, m] = row.monthKey.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();

    const weeks: PromesWeekSlot[] = [];
    for (let w = 1; w <= 5; w++) {
      const startDay = (w - 1) * 7 + 1;
      const endDay = Math.min(w * 7, daysInMonth);
      if (startDay > daysInMonth) {
        weeks.push({
          key: `${row.monthKey}-W${w}`,
          monthKey: row.monthKey,
          monthLabel: row.monthLabel,
          weekNum: w,
          isBlocked: true,
          reason: 'Di luar kalender bulan',
        });
        continue;
      }

      let activeDays = 0;
      let effDays = 0;
      const reasons = new Set<string>();
      for (let d = startDay; d <= endDay; d++) {
        const dt = new Date(y, m - 1, d);
        const info = isDateEffective(
          dt,
          calendar.sem1Start,
          calendar.sem1End,
          calendar.sem2Start,
          calendar.sem2End,
          calendar.workdaysPerWeek,
          calendar.events
        );
        if (info.inSemester && isWorkday(dt, calendar.workdaysPerWeek)) {
          activeDays++;
          if (info.effective) effDays++;
          else info.events.filter((e) => !e.isEffective).forEach((e) => reasons.add(e.title));
        }
      }

      const isBlocked = activeDays === 0 || effDays < Math.ceil(activeDays / 2);
      weeks.push({
        key: `${row.monthKey}-W${w}`,
        monthKey: row.monthKey,
        monthLabel: row.monthLabel,
        weekNum: w,
        isBlocked,
        reason: isBlocked ? (Array.from(reasons).join(', ') || 'Minggu tidak efektif / libur') : undefined,
      });
    }

    return {
      monthKey: row.monthKey,
      monthLabel: row.monthLabel,
      weeks,
    };
  });

  return { months, totalEffectiveWeeks };
}
