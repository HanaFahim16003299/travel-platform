// Budget of a public itinerary: Habiba Karim (IT3, ITN-21)
import { formatMoney } from '@/lib/itinerary-format';
import { summarizeBudget } from '@/lib/public-itineraries';
import type { BudgetEntry, TransportCost } from '@/types/itinerary';

export function PublicBudget({ entries, transports }: { entries?: BudgetEntry[]; transports?: TransportCost[] }) {
  const budgets = summarizeBudget(entries, transports);
  if (budgets.length === 0) return null;

  return (
    <section aria-labelledby="public-budget-heading" className="flex flex-col gap-3">
      <h2 id="public-budget-heading" className="text-xl font-semibold">
        Budget
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {budgets.map((budget) => (
          <div key={budget.currency} className="rounded-card border border-gray-200 p-4">
            <dl className="flex flex-col gap-1 text-sm">
              {budget.rows.map((row) => (
                <div key={row.key} className="flex justify-between gap-3">
                  <dt className="text-muted-500">{row.label}</dt>
                  <dd>{formatMoney(row.amount, budget.currency)}</dd>
                </div>
              ))}
              <div className="mt-1 flex justify-between gap-3 border-t border-gray-200 pt-2 font-semibold">
                <dt>Total</dt>
                <dd>{formatMoney(budget.total, budget.currency)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-500">Amounts are shown in the currency the author entered them in.</p>
    </section>
  );
}
