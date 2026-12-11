// BudgetSummaryPanel component: Hana Fahim
import { formatDate } from '@/lib/format-date';
import { SUMMARY_CATEGORIES, SUMMARY_CATEGORY_LABELS } from '@/lib/itinerary-constants';
import { formatMoney } from '@/lib/itinerary-format';
import type { BudgetSummary } from '@/types/itinerary';

// ITN-14 / ITN-18: the whole budget in the traveller's own currency, split by category and by day.
export function BudgetSummaryPanel({ summary }: { summary: BudgetSummary | null }) {
  if (!summary) {
    return (
      <section aria-labelledby="budget-heading" className="flex flex-col gap-2">
        <h2 id="budget-heading" className="text-xl font-semibold">
          Budget
        </h2>
        <p role="status" className="rounded-card bg-gray-50 px-4 py-3 text-muted-500">
          The budget summary could not be loaded. Reload the page to try again.
        </p>
      </section>
    );
  }

  const money = (amount: number) => formatMoney(amount, summary.currency);

  return (
    <section aria-labelledby="budget-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="budget-heading" className="text-xl font-semibold">
          Budget
        </h2>
        <p className="text-2xl font-bold">{money(summary.total)}</p>
      </div>
      <p className="text-sm text-muted-500">
        Shown in {summary.currency}, the currency in your profile.
        {summary.rateDate && ` Other currencies are converted with the exchange rates of ${formatDate(summary.rateDate)}.`}
      </p>

      {summary.unconverted.length > 0 && (
        <p role="status" className="rounded-card bg-yellow-50 px-3 py-2 text-sm">
          Not included in the total because there is no exchange rate for them:{' '}
          {summary.unconverted.map((item) => formatMoney(item.amount, item.currency)).join(', ')}.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold">By category</h3>
          <dl className="flex flex-col gap-1">
            {SUMMARY_CATEGORIES.map((category) => (
              <div key={category} className="flex justify-between gap-4 border-b border-gray-100 py-1">
                <dt>{SUMMARY_CATEGORY_LABELS[category]}</dt>
                <dd className="tabular-nums">{money(summary.byCategory[category])}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="mb-2 font-semibold">By day</h3>
          {summary.byDay.length === 0 ? (
            <p className="text-sm text-muted-500">Add a day to start your budget.</p>
          ) : (
            <dl className="flex flex-col gap-1">
              {summary.byDay.map((day) => (
                <div key={day.dayId} className="flex justify-between gap-4 border-b border-gray-100 py-1">
                  <dt>
                    Day {day.dayNumber} <span className="text-muted-500">· {formatDate(day.date)}</span>
                  </dt>
                  <dd className="tabular-nums">{money(day.total)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
