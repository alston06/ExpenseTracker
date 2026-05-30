import { getDatabaseInstance } from './db-client';
import { getAllBudgets } from './db-service';

/**
 * Budget Engine
 * - Checks budgets for threshold breaches (50/75/90/100%)
 * - Throttles alerts to max 1 per category per day using budgets.lastAlertAt
 * - Inserts an alert row into alerts table when needed
 */

export async function runBudgetChecks(month: string): Promise<void> {
  const db = getDatabaseInstance();

  try {
    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum}-01`;
    const nextMonth = new Date(parseInt(year), parseInt(monthNum), 1);
    const lastDayOfMonth = new Date(nextMonth.getTime() - 1).getDate();
    const endDate = `${year}-${monthNum}-${String(lastDayOfMonth).padStart(2, '0')}`;

    const budgets = await getAllBudgets();

    const thresholds = [50, 75, 90, 100];

    for (const b of budgets) {
      try {
        // Sum category spend for this month
        const res = await db.getAllAsync<any[]>(
          `SELECT SUM(amount) as total FROM transactions WHERE category = ? AND date BETWEEN ? AND ? AND transactionType = 'debit' AND isDuplicate = 0`,
          [b.category, startDate, endDate]
        );

        const spent = res?.[0]?.total ? parseFloat(res[0].total) : 0;
        const budgetAmount = b.amount || 0;
        if (!budgetAmount || budgetAmount <= 0) continue;

        const percent = (spent / budgetAmount) * 100;

        // Determine highest threshold crossed
        let crossed: number | null = null;
        for (const t of thresholds) {
          if (percent >= t) crossed = t;
        }

        if (!crossed) continue; // nothing to do

        // Check lastAlertAt to throttle (max 1 per category per day)
        const lastAlertAt = b.lastAlertAt ? new Date(b.lastAlertAt) : null;
        const now = new Date();
        let shouldAlert = false;
        if (!lastAlertAt) {
          shouldAlert = true;
        } else {
          const diffDays = Math.floor((now.getTime() - lastAlertAt.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays >= 1) shouldAlert = true;
        }

        if (!shouldAlert) continue;

        // Insert alert
        const alertId = `alert_${Date.now()}_${Math.random().toString(36).substr(2,6)}`;
        const message = `You have reached ${Math.round(percent)}% of your ${b.category} budget (₹${spent.toLocaleString('en-IN')} / ₹${budgetAmount.toLocaleString('en-IN')}).`;

        await db.runAsync(
          `INSERT INTO alerts (id, type, category, threshold, message, isRead, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [alertId, 'budget_threshold', b.category, crossed, message, 0, new Date().toISOString()]
        );

        // Update budgets.lastAlertAt
        await db.runAsync(
          `UPDATE budgets SET lastAlertAt = ? WHERE category = ?`,
          [new Date().toISOString(), b.category]
        );
      } catch (innerErr) {
        console.warn('Budget check failed for category', b.category, innerErr);
      }
    }
  } catch (err) {
    console.error('runBudgetChecks error:', err);
    throw err;
  }
}
