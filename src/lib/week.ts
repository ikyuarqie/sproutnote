import {
  startOfWeek,
  endOfWeek,
  addWeeks,
  format,
  parseISO,
  isValid,
} from 'date-fns';

export function getWeekBounds(reference: Date = new Date()) {
  const start = startOfWeek(reference, { weekStartsOn: 1 });
  const end = endOfWeek(reference, { weekStartsOn: 1 });
  // Default display window Mon–Fri
  const friday = new Date(start);
  friday.setDate(start.getDate() + 4);
  return { start, end: friday, sunday: end };
}

export function formatWeekLabel(start: Date, end: Date): string {
  const sameMonth = start.getMonth() === end.getMonth();
  if (sameMonth) {
    return `${format(start, 'MMM d')} – ${format(end, 'd, yyyy')}`;
  }
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`;
}

export function toInputDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function fromInputDate(value: string): Date | null {
  if (!value) return null;
  const d = parseISO(value);
  return isValid(d) ? d : null;
}

export function shiftWeek(startIso: string, delta: number) {
  const start = fromInputDate(startIso) ?? getWeekBounds().start;
  const nextStart = addWeeks(start, delta);
  const friday = new Date(nextStart);
  friday.setDate(nextStart.getDate() + 4);
  return {
    start: toInputDate(nextStart),
    end: toInputDate(friday),
    label: formatWeekLabel(nextStart, friday),
  };
}

export function currentWeekDefaults() {
  const { start, end } = getWeekBounds();
  return {
    start: toInputDate(start),
    end: toInputDate(end),
    label: formatWeekLabel(start, end),
  };
}
