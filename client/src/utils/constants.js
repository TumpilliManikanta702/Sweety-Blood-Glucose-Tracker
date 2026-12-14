export const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export const GLUCOSE_MIN = 40;
export const GLUCOSE_MAX = 600;

export function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getGlucoseStatus(value) {
  if (value < 70) {
    return { label: 'Low', color: 'text-amber-700 bg-amber-50 border-amber-200' };
  }
  if (value <= 140) {
    return { label: 'In Range', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  }
  if (value <= 180) {
    return { label: 'Elevated', color: 'text-orange-700 bg-orange-50 border-orange-200' };
  }
  return { label: 'High', color: 'text-rose-700 bg-rose-50 border-rose-200' };
}
