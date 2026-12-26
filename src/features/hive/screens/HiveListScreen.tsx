import { Stack, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing } from '../../../theme';
import { BulkActionBar, type BulkHiveStatus } from '../components/BulkActionBar';
import { HiveCard } from '../components/HiveCard';
import { HiveFilterBar, type HiveStatusFilterValue } from '../components/HiveFilterBar';
import { useHiveList } from '../hooks/useHiveList';
import { useHiveSelection } from '../hooks/useHiveSelection';

export const hiveListTitle = () => t('hive.list.title');

const STATUS_FILTERS: readonly HiveStatusFilterValue[] = [
  'active',
  'all',
  'dead',
  'sold',
  'merged',
];
const STATUSES: readonly BulkHiveStatus[] = ['active', 'dead', 'sold', 'merged'];

/**
 * Kovan listesi (TODO.md T2.4): arama, durum filtresi, toplu durum değişikliği, taşıma (T2.6), QR etiket (T2.7)
 * ve altta "QR okut" (T2.8). `apiaryId` verilirse yalnızca o arılığın kovanları. Sanal listedir; satırlar
 * `memo`'lu `HiveCard`.
 */
export function HiveListScreen({ apiaryId }: { apiaryId: string | null }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const list = useHiveList(apiaryId);
  const visibleIds = useMemo(() => list.items.map((item) => item.hive.id), [list.items]);
  const selection = useHiveSelection(visibleIds);
  const selected = useMemo(() => new Set(selection.selectedIds), [selection.selectedIds]);
  const add = () => apiaryId && router.push({ pathname: '/hives/new', params: { apiaryId } });
  const open = useCallback(
    (id: string) => router.push({ pathname: '/hives/[id]', params: { id } }),
    [router],
  );

  const openWithSelection = (
    pathname: '/hives/relocate' | '/hives/qr-print' | '/feedings/new' | '/treatments/new',
  ) => {
    const ids = selection.selectedIds.join(',');
    selection.cancel();
    router.push({ pathname, params: { ids } });
  };

  if (!list.loaded) return <View style={styles.screen} />;

  const empty =
    list.total === 0 ? (
      <EmptyState
        icon="beehive-outline"
        title={t('hive.list.emptyTitle')}
        message={t('hive.list.emptyMessage')}
      />
    ) : (
      <EmptyState
        icon="magnify"
        title={t('hive.list.noMatchTitle')}
        message={t('hive.list.noMatchMessage')}
      />
    );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: list.apiaryName ?? hiveListTitle() }} />
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.hive.id}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={15}
        windowSize={7}
        ListHeaderComponent={
          <HiveFilterBar
            query={list.query}
            status={list.status}
            statuses={STATUS_FILTERS}
            counts={list.statusCounts}
            shown={list.items.length}
            canSelect={!selection.selecting}
            onQueryChange={list.setQuery}
            onStatusChange={list.setStatus}
            onSelect={() => selection.start()}
          />
        }
        ListEmptyComponent={empty}
        ItemSeparatorComponent={Gap}
        renderItem={({ item }) => (
          <HiveCard
            id={item.hive.id}
            number={item.hive.number}
            name={item.hive.name}
            status={item.hive.status}
            apiaryName={item.apiaryName}
            selecting={selection.selecting}
            selected={selected.has(item.hive.id)}
            onToggle={selection.toggle}
            onOpen={open}
            onLongPress={selection.start}
          />
        )}
      />
      {selection.selecting ? (
        <BulkActionBar
          selectedCount={selection.selectedIds.length}
          statuses={STATUSES}
          failed={selection.failed}
          sheetVisible={selection.sheetVisible}
          onSelectAll={selection.selectAll}
          onCancel={selection.cancel}
          onOpenStatus={selection.openStatusSheet}
          onCloseStatus={selection.closeStatusSheet}
          onChooseStatus={selection.applyStatus}
          onRelocate={() => openWithSelection('/hives/relocate')}
          onPrintLabels={() => openWithSelection('/hives/qr-print')}
          onFeed={() => openWithSelection('/feedings/new')}
          onTreat={() => openWithSelection('/treatments/new')}
        />
      ) : (
        <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.action}>
            <Button
              variant="secondary"
              icon="qrcode-scan"
              label={t('scanner.open')}
              onPress={() => router.push('/scanner')}
            />
          </View>
          {apiaryId ? (
            <View style={styles.action}>
              <Button label={t('hive.list.add')} icon="plus" onPress={add} />
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

const Gap = () => <View style={styles.gap} />;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen },
  // Kovanlar ayrı kartlar (tasarım v2).
  gap: { height: spacing.md },
  // Büyük yazıda iki düğme yan yana sığmazsa alt alta geçer.
  dock: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  action: { flexGrow: 1 },
});
