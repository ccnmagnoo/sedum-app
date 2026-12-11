import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { deviceLanguage } from '@/i18n';
import type { Language } from '@/i18n/languages';
import type { Translate } from '@/features/watering/ui/format';
import { ACTIONS, configureNotifications, digestsFor, rescheduleNotifications } from './notifications';
import { useSnapshot } from './SnapshotProvider';

/**
 * Side effects that follow the data, rendered once under the providers:
 * - language from settings (or the device),
 * - reminders rescheduled after every change (main path, SPECS 10),
 * - notification actions open a quick sheet in the app (M2).
 */
export function AppSync() {
  const s = useSnapshot();
  const { t, i18n } = useTranslation();
  const configured = useRef(false);
  const tx = t as unknown as Translate;

  const language: Language = s.settings.language === 'system' ? deviceLanguage() : s.settings.language;
  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
  }, [i18n, language]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!configured.current) {
        await configureNotifications(tx);
        configured.current = true;
      }
      if (cancelled) return;
      const digests = digestsFor(s, new Date(), language, tx('plants:untitled'));
      await rescheduleNotifications(digests, tx);
    })().catch(() => {
      // Scheduling is best effort: the plan in the app stays correct even if the OS refuses (shown on Today).
    });
    return () => {
      cancelled = true;
    };
  }, [s, t, tx, language]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { plantIds?: unknown } | undefined;
      const ids = Array.isArray(data?.plantIds) ? data.plantIds.filter((x): x is string => typeof x === 'string') : [];
      const action = response.actionIdentifier;
      const mode = action === ACTIONS.watered ? 'water' : action === ACTIONS.stillWet ? 'still_wet' : action === ACTIONS.postpone ? 'postpone' : null;
      if (mode && ids.length > 0) router.push({ pathname: '/quick', params: { mode, ids: ids.join(',') } });
      else router.navigate('/');
    });
    return () => sub.remove();
  }, []);

  return null;
}
