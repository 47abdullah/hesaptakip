type Locale = 'tr' | 'en';

const CATEGORY_NAME_MAP: Record<string, string> = {
  Kira: 'Rent',
  Market: 'Groceries',
  Faturalar: 'Bills',
  'Ula\u015f\u0131m': 'Transport',
  Yemek: 'Dining',
  'Al\u0131\u015fveri\u015f': 'Shopping',
  'Sa\u011fl\u0131k': 'Health',
  'Maa\u015f': 'Salary',
  Prim: 'Bonus',
  Faiz: 'Interest',
  'Alt\u0131n': 'Gold',
  'D\u00f6viz': 'FX',
};

const CATEGORY_NAME_MAP_REVERSE = Object.entries(CATEGORY_NAME_MAP).reduce(
  (acc, [trName, enName]) => {
    acc[enName] = trName;
    return acc;
  },
  {} as Record<string, string>
);

export const translateCategoryName = (name: string, locale: Locale): string => {
  if (locale === 'en' && CATEGORY_NAME_MAP[name]) {
    return CATEGORY_NAME_MAP[name];
  }
  if (locale === 'tr' && CATEGORY_NAME_MAP_REVERSE[name]) {
    return CATEGORY_NAME_MAP_REVERSE[name];
  }
  return name;
};
