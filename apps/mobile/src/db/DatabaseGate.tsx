import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen } from '@/components';
import { db } from './client';
import migrations from './migrations/migrations';

/** Applies pending migrations before rendering the app. Never deletes user data (golden rule 10). */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const { success, error } = useMigrations(db, migrations);
  const { t } = useTranslation();
  if (error) {
    return (
      <Screen>
        <EmptyState body={t('state.dbError')} />
      </Screen>
    );
  }
  if (!success) return null; // splash is still visible
  return children;
}
