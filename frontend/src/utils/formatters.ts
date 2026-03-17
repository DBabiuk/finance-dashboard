export type Currency = 'USD' | 'EUR' | 'RUB' | 'GBP';

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  USD: '$',
  EUR: '€',
  RUB: '₽',
  GBP: '£',
};

export const formatCurrency = (amount: string | number, currency: Currency = 'USD'): string => {
  const num = parseFloat(String(amount));
  const symbol = CURRENCY_SYMBOLS[currency] ?? '';
  const abs = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${num < 0 ? '-' : ''}${symbol}${abs}`;
};

export const formatDate = (dateStr: string): string => {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatMonth = (monthStr: string): string => {
  const [year, month] = monthStr.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
  });
};

export const formatPercent = (value: number, decimals = 1): string => {
  return `${value.toFixed(decimals)}%`;
};
