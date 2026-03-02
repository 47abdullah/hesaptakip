function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function startOfMonthTs(date: number | Date): number {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0).getTime();
}

export function endOfMonthTs(date: number | Date): number {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
}

export function addMonths(dateTs: number, count: number): number {
  const d = new Date(dateTs);
  const day = d.getDate();
  d.setMonth(d.getMonth() + count, 1);
  const month = d.getMonth();
  d.setDate(Math.min(day, daysInMonth(d.getFullYear(), month)));
  return d.getTime();
}
