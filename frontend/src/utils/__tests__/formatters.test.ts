import { formatCurrency, formatDate, formatMonth, formatPercent } from '../formatters';

describe('formatCurrency', () => {
  it('formats positive USD amount', () => {
    expect(formatCurrency('1234.5', 'USD')).toBe('$1,234.50');
  });

  it('formats zero', () => {
    expect(formatCurrency(0, 'USD')).toBe('$0.00');
  });

  it('formats negative amount with minus sign', () => {
    expect(formatCurrency('-500.00', 'USD')).toBe('-$500.00');
  });

  it('formats EUR with correct symbol', () => {
    expect(formatCurrency('1000', 'EUR')).toBe('€1,000.00');
  });

  it('formats RUB with correct symbol', () => {
    expect(formatCurrency('50000', 'RUB')).toBe('₽50,000.00');
  });

  it('formats GBP with correct symbol', () => {
    expect(formatCurrency('750.5', 'GBP')).toBe('£750.50');
  });

  it('accepts numeric input', () => {
    expect(formatCurrency(99.99, 'USD')).toBe('$99.99');
  });

  it('rounds to 2 decimal places', () => {
    expect(formatCurrency('1.999', 'USD')).toBe('$2.00');
  });
});

describe('formatDate', () => {
  it('formats ISO date string', () => {
    expect(formatDate('2024-01-15')).toBe('Jan 15, 2024');
  });

  it('formats end of month date', () => {
    expect(formatDate('2024-12-31')).toBe('Dec 31, 2024');
  });

  it('formats start of year', () => {
    expect(formatDate('2024-01-01')).toBe('Jan 1, 2024');
  });
});

describe('formatMonth', () => {
  it('formats year-month string', () => {
    expect(formatMonth('2024-01')).toBe('Jan 2024');
  });

  it('formats December', () => {
    expect(formatMonth('2023-12')).toBe('Dec 2023');
  });
});

describe('formatPercent', () => {
  it('formats with 1 decimal by default', () => {
    expect(formatPercent(75.123)).toBe('75.1%');
  });

  it('formats with 0 decimals', () => {
    expect(formatPercent(50, 0)).toBe('50%');
  });

  it('formats 100%', () => {
    expect(formatPercent(100)).toBe('100.0%');
  });
});
