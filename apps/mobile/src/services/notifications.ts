import { palette } from '@sedum/shared/theme';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { scheduleDigests, type Digest } from '@/features/notifications/domain/digest';
import { projectPlant } from '@/features/watering/domain/projection';
import { isGeneric, SPECIES_BY_ID, type Snapshot } from './snapshot';
import { displayName } from '@/features/plants/domain/names';
import type { Translate } from '@/features/watering/ui/format';

/** Local notifications only (SPECS 10). One channel, one category with three quick actions. */
export const CHANNEL_ID = 'daily-summary';
export const CATEGORY_ID = 'daily-round';
export const ACTIONS = { watered: 'watered', stillWet: 'still-wet', postpone: 'postpone' } as const;

Notifications.setNotificationHandler({
  handleNotification: () => Promise.resolve({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function configureNotifications(t: Translate): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: t('common:notifications.channel'),
      // eslint-disable-next-line import/namespace -- re-exported enum (export *) that the import plugin cannot resolve
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: palette.light.primary,
    });
  }
  // The actions open the app on a quick sheet (M2); handling them in the background comes later (SPECS 10).
  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    { identifier: ACTIONS.watered, buttonTitle: t('common:notifications.actionWatered'), options: { opensAppToForeground: true } },
    { identifier: ACTIONS.stillWet, buttonTitle: t('common:notifications.actionStillWet'), options: { opensAppToForeground: true } },
    { identifier: ACTIONS.postpone, buttonTitle: t('common:notifications.actionPostpone'), options: { opensAppToForeground: true } },
  ]);
}

export async function notificationsGranted(): Promise<boolean> {
  const s = await Notifications.getPermissionsAsync();
  return s.granted;
}

/** Asked in context, after explaining why (REQ-ONB-01, SPECS 10). */
export async function requestNotifications(): Promise<boolean> {
  const s = await Notifications.requestPermissionsAsync();
  return s.granted;
}

export function digestText(t: Translate, d: Digest): { title: string; body: string } {
  const names = d.names.join(', ');
  const title = t('common:notifications.title');
  if (d.checkOnly) {
    const body = d.more > 0 ? t('common:notifications.checkMore', { names, count: d.more }) : t('common:notifications.check', { names });
    return { title, body };
  }
  const body =
    d.more > 0
      ? t('common:notifications.bodyMore', { names, count: d.more, ml: d.totalMl })
      : t('common:notifications.body', { names, count: d.plantIds.length, ml: d.totalMl });
  return { title, body };
}

/** Pure part of rescheduling: what to schedule for this snapshot. */
export function digestsFor(s: Snapshot, now: Date, lang: 'es' | 'en' | 'pt-BR', fallbackName: string): Digest[] {
  const items = s.plants.flatMap((p) => {
    const plan = s.plans.get(p.id);
    if (!plan) return [];
    const species = p.speciesId ? SPECIES_BY_ID.get(p.speciesId) : undefined;
    return projectPlant(p, species, plan, s.ctx, isGeneric(p), 14);
  });
  const names = new Map(s.plants.map((p) => [p.id, displayName(p.name, p.speciesId ? SPECIES_BY_ID.get(p.speciesId) : undefined, lang) ?? fallbackName]));
  return scheduleDigests({
    now,
    today: s.today,
    timeZone: s.home.timeZone,
    reminderTime: s.settings.reminderTime,
    quietHours: s.settings.quietHours,
    items,
    names,
  });
}

/**
 * Replaces every scheduled reminder with the next 14 days of digests (main path: on open and after each event;
 * background refresh is best effort, SPECS 4.7). Does nothing without permission.
 */
export async function rescheduleNotifications(digests: readonly Digest[], t: Translate): Promise<void> {
  if (!(await notificationsGranted())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const d of digests) {
    const { title, body } = digestText(t, d);
    await Notifications.scheduleNotificationAsync({
      content: { title, body, categoryIdentifier: CATEGORY_ID, data: { date: d.date, plantIds: d.plantIds } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d.at, channelId: CHANNEL_ID },
    });
  }
}
