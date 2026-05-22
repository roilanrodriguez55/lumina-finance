// Lumina Finance - Theme Constants

export const COLORS = {
  // Background
  bg: '#121212',
  surface: 'rgba(26, 20, 16, 0.7)',
  surfaceSolid: '#1A1410',

  // Accents
  accentGreen: '#A3E635',
  accentAmber: '#FBBF24',
  accentLavender: '#C084FC',

  // Text
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',

  // UI Elements
  cardBg: 'rgba(255, 255, 255, 0.03)',
  border: 'rgba(255, 255, 255, 0.1)',
};

export const CATEGORIES = [
  { id: 'comida', name: 'Comida', color: '#F87171' },
  { id: 'transporte', name: 'Transporte', color: '#60A5FA' },
  { id: 'ocio', name: 'Ocio', color: '#FBBF24' },
  { id: 'shopping', name: 'Compras', color: '#F472B6' },
  { id: 'salud', name: 'Salud', color: '#34D399' },
  { id: 'servicios', name: 'Servicios', color: '#A78BFA' },
] as const;

export const EXCHANGE_RATES = {
  USD: 1,
  EUR: 1.08,
  ETH: 3120.00,
  ARS: 0.001,
};

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('es-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};