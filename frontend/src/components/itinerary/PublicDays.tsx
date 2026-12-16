// Days and activities of a public itinerary, read-only: Habiba Karim (IT3, ITN-21)
import { formatDate } from '@/lib/format-date';
import { cityLabel, formatMoney } from '@/lib/itinerary-format';
import type { Activity, ItineraryDay } from '@/types/itinerary';

interface PublicDaysProps {
  days: ItineraryDay[];
  activities?: Activity[];
  cityNames: Map<string, string>;
}

export function PublicDays({ days, activities = [], cityNames }: PublicDaysProps) {
  if (days.length === 0) {
    return <p className="text-muted-500">The author has not added any days yet.</p>;
  }

  const byDay = new Map<string, Activity[]>();
  for (const activity of activities) {
    byDay.set(activity.dayId, [...(byDay.get(activity.dayId) ?? []), activity]);
  }
  // Activities with a time first, in time order; the rest keep their order.
  const sorted = (list: Activity[]) => [...list].sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));

  return (
    <section aria-labelledby="public-days-heading" className="flex flex-col gap-4">
      <h2 id="public-days-heading" className="text-xl font-semibold">
        Day by day
      </h2>
      <ol className="flex flex-col gap-4">
        {days.map((day) => {
          const dayActivities = sorted(byDay.get(day._id) ?? []);
          return (
            <li key={day._id} className="rounded-card border border-gray-200 p-5">
              <h3 className="text-lg font-semibold wrap-break-word">
                Day {day.dayNumber} · {cityLabel(cityNames, day.cityId)}
              </h3>
              <p className="text-sm text-muted-500">{formatDate(day.date)}</p>
              {day.title && <p className="mt-1 font-medium wrap-break-word">{day.title}</p>}
              {day.notes && <p className="mt-1 whitespace-pre-line wrap-break-word">{day.notes}</p>}

              {dayActivities.length > 0 && (
                <ul className="mt-3 flex flex-col gap-3">
                  {dayActivities.map((activity) => (
                    <li key={activity._id} className="rounded-card bg-gray-50 p-3">
                      <p className="font-medium wrap-break-word">
                        {activity.time && <span className="mr-2 text-muted-500">{activity.time}</span>}
                        {activity.name}
                      </p>
                      {activity.description && (
                        <p className="mt-1 whitespace-pre-line text-sm wrap-break-word">{activity.description}</p>
                      )}
                      {activity.cost !== undefined && activity.currency && (
                        <p className="mt-1 text-sm text-muted-500">{formatMoney(activity.cost, activity.currency)}</p>
                      )}
                      {activity.images.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {activity.images.map((src) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={src}
                              src={src}
                              alt={`${activity.name}`}
                              loading="lazy"
                              className="h-24 w-32 rounded-card object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
