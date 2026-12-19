import { daysInMonth, monthLabel, shiftMonth } from '../utils/date.js';

export function summarize(totalBudget, totalExpenses) {
  return {
    totalBudget, totalExpenses,
    remainingBalance: totalBudget - totalExpenses,
    utilization: totalBudget ? totalExpenses / totalBudget * 100 : null
  };
}

export function spendingState(summary) {
  if (summary.remainingBalance < 0) return 'over';
  if (!summary.totalBudget) return 'empty';
  if (summary.remainingBalance === 0) return 'exhausted';
  if (summary.utilization >= 80) return 'near';
  return 'normal';
}

export function dailyTrend(month, rows) {
  const totals = new Map(rows.map(row => [row.day, row.amount]));
  return Array.from({ length: daysInMonth(month) }, (_, index) => ({
    label: String(index + 1), amount: totals.get(index + 1) || 0
  }));
}

export function monthlyTrend(month, rows) {
  const totals = new Map(rows.map(row => [row.month, row.amount]));
  return Array.from({ length: 6 }, (_, index) => {
    const key = shiftMonth(month, index - 5);
    return { key, label: monthLabel(key, true), amount: totals.get(key) || 0 };
  });
}
