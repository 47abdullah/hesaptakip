function getSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1000.1);
  const group = parts.find((part) => part.type === 'group')?.value ?? ',';
  const decimal = parts.find((part) => part.type === 'decimal')?.value ?? '.';
  return { group, decimal };
}

export function formatMoney(amount: number, currency: string, locale = 'tr-TR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function parseMoneyInput(text: string, locale = 'tr-TR'): number {
  const { group, decimal } = getSeparators(locale);
  let normalized = text.replace(new RegExp('\\' + group, 'g'), '');
  normalized = normalized.replace(new RegExp('\\' + decimal), '.');
  normalized = normalized.replace(/[^0-9.-]/g, '');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : 0;
}
