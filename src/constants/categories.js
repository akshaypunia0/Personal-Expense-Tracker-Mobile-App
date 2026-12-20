export const BUDGET_STYLE = { color: '#8A6D3B', icon: 'add-circle-outline' };

export const CATEGORY_STYLES = [
  { color: '#A14D32', icon: 'restaurant-outline' },
  { color: '#365ABE', icon: 'bus-outline' },
  { color: '#28765A', icon: 'basket-outline' },
  { color: '#9B4984', icon: 'bag-handle-outline' },
  { color: '#986418', icon: 'receipt-outline' },
  { color: '#6D50B3', icon: 'game-controller-outline' },
  { color: '#586B75', icon: 'apps-outline' },
  { color: '#247D87', icon: 'heart-outline' },
  { color: '#A34A58', icon: 'cafe-outline' },
  { color: '#5F7130', icon: 'home-outline' }
];

export const DEFAULT_CATEGORIES = ['Food', 'Travel', 'Groceries', 'Shopping', 'Bills',
  'Entertainment', 'Other'].map((name, index) => ({ name, ...CATEGORY_STYLES[index] }));

export function ensureDistinctColors(rows) {
  const used = new Set();
  return rows.map(row => {
    let color = row.color;
    if (used.has(color)) {
      const fallback = CATEGORY_STYLES.find(style => !used.has(style.color) && style.color !== color);
      if (!fallback) return row;
      color = fallback.color;
    }
    used.add(color);
    return { ...row, color };
  });
}
