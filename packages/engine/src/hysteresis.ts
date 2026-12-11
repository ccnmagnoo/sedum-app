import { daysBetween } from './dates';

/**
 * Plan stability (SPECS 6.9): if the new due date differs by <= 1 day from the previous one and the
 * previous notification is more than 24 h away, keep the previous date so the calendar does not "dance".
 */
export function stableDueDate(previousDue: string | null, newDue: string, hoursUntilPreviousNotification: number): string {
  if (previousDue === null) return newDue;
  const diff = Math.abs(daysBetween(previousDue, newDue));
  return diff <= 1 && hoursUntilPreviousNotification > 24 ? previousDue : newDue;
}
