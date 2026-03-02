export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  background: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  positive: string;
  expense: string;
};

export const getThemeColors = (mode: ThemeMode): ThemeColors => {
  if (mode === 'dark') {
    return {
      background: '#0B0F14',
      card: '#111827',
      text: '#F8FAFC',
      muted: '#94A3B8',
      border: '#1F2937',
      primary: '#4F6BFF',
      positive: '#3DD68C',
      expense: '#FF6B6B',
    };
  }

  return {
    background: '#F5F7FA',
    card: '#FFFFFF',
    text: '#0F172A',
    muted: '#64748B',
    border: '#E2E8F0',
    primary: '#1F3C88',
    positive: '#4CAF50',
    expense: '#E74C3C',
  };
};
