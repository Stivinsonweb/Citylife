export const parsePrice = (price: string): number => {
  const digits = price.replace(/[^\d]/g, '');
  return Number(digits) || 0;
};

export const formatCurrency = (amount: number): string => {
  const formatted = Math.abs(amount).toLocaleString('es-CO');
  const sign = amount < 0 ? '-' : amount > 0 ? '+' : '';
  return `${sign}$${formatted}`;
};

export const cn = (...classes: (string | false | undefined | null)[]): string =>
  classes.filter(Boolean).join(' ');

export const getInitials = (name: string): string =>
  name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
