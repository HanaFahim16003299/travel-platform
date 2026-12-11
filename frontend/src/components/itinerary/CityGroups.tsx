// CityGroups component: Hana Fahim
import { formatDate } from '@/lib/format-date';
import { cityLabel, formatMoney } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import type { BudgetSummary, CityGroup } from '@/types/itinerary';

interface CityGroupsProps {
  groups: CityGroup[];
  cityNames: Map<string, string>;
  // The budget, for each group's subtotal. null when it could not be loaded.
  summary: BudgetSummary | null;
}

// ITN-09: consecutive days in the same city, each with its number of days and its budget subtotal.
export function CityGroups({ groups, cityNames, summary }: CityGroupsProps) {
  if (groups.length === 0) return null;

  // The summary lists the groups in the same order as the itinerary.
  const subtotal = (index: number) => summary?.cityGroups[index]?.total;

  return (
    <section aria-labelledby="city-groups-heading" className="flex flex-col gap-3">
      <h2 id="city-groups-heading" className="text-xl font-semibold">
        Cities
      </h2>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group, index) => (
          <li key={`${group.cityId}-${group.fromDay}`} className="rounded-card border border-gray-200 p-4">
            <p className="font-semibold wrap-break-word">{cityLabel(cityNames, group.cityId)}</p>
            <p className="text-sm text-muted-500">
              {group.fromDay === group.toDay ? `Day ${group.fromDay}` : `Days ${group.fromDay}–${group.toDay}`} ·{' '}
              {pluralize(group.dayIds.length, 'day')}
            </p>
            <p className="text-sm text-muted-500">
              {formatDate(group.startDate)}
              {group.startDate !== group.endDate && ` – ${formatDate(group.endDate)}`}
            </p>
            <p className="mt-2 text-sm">
              <span className="text-muted-500">Budget: </span>
              {subtotal(index) === undefined || !summary ? '–' : formatMoney(subtotal(index)!, summary.currency)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
