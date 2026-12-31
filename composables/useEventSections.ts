export type EventSectionPartition<T> = {
  upcomingEvents: T[];
  previousEvents: T[];
  shouldShowSections: boolean;
};

export function partitionEventsByVisitTime<T extends { date: string }>(
  events: readonly T[],
  visitedAt: number,
  currentPage: number,
): EventSectionPartition<T> {
  const upcomingEvents: T[] = [];
  const previousEvents: T[] = [];

  for (const event of events) {
    const timestamp = event.date ? Date.parse(event.date) : Number.NaN;
    if (!Number.isNaN(timestamp) && timestamp > visitedAt) {
      upcomingEvents.push(event);
    } else {
      previousEvents.push(event);
    }
  }

  const isFirstPage = currentPage <= 1;
  const shouldShowSections = isFirstPage || upcomingEvents.length > 0;

  return {
    upcomingEvents,
    previousEvents,
    shouldShowSections,
  };
}
