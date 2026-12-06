import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseAsync } from 'expo-sqlite';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import migrations from '../../../drizzle/migrations';

import { DATABASE_NAME, getDatabase } from './client';

/**
 * Web'de expo-sqlite tek bir worker kullanır ve senkron çağrılar onu yalnızca çok kısa süre
 * bekler; worker henüz yüklenmemişse `openDatabaseSync` "Sync operation timeout" verir.
 * Bu yüzden web'de önce bir asenkron açma/kapama ile worker'ın hazır olması beklenir.
 */
function useSqliteWorkerReady(): boolean {
  const [ready, setReady] = useState(Platform.OS !== 'web');
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    if (ready) return;
    openDatabaseAsync(DATABASE_NAME)
      .then((db) => db.closeAsync())
      .then(() => setReady(true), setError);
  }, [ready]);
  if (error) throw error;
  return ready;
}

/**
 * Uygulama açılışında yerel migration'ları uygular; bitene kadar altındaki ekranları göstermez.
 * Migration hata verirse hatayı fırlatır; kök hata ekranı (ErrorBoundary) yakalar.
 */
export function DatabaseGate({ children }: { children: ReactNode }) {
  if (!useSqliteWorkerReady()) return null;
  return <MigrationGate>{children}</MigrationGate>;
}

function MigrationGate({ children }: { children: ReactNode }) {
  const { success, error } = useMigrations(getDatabase(), migrations);
  if (error) throw error;
  if (!success) return null;
  return <>{children}</>;
}
