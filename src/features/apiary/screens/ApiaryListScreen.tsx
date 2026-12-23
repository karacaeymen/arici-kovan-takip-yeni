import { useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { FloatingButton } from '../../../components/ui/FloatingButton/FloatingButton';
import { t } from '../../../i18n';
import { colors, CONTROL_HEIGHT, spacing, TAB_BAR_CLEARANCE, typography } from '../../../theme';
import { ApiaryCard } from '../components/ApiaryCard';
import { useApiaries } from '../hooks/useApiaries';

const Gap = () => <View style={styles.gap} />;

/** Arılıklar sekmesi (TODO.md T2.2): işletmenin arılıkları; altta yüzen "QR okut" ve "Arılık ekle".
 * Liste cam başlığın ve yüzen sekme çubuğunun altından kayar (tasarım v4). */
export function ApiaryListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { loaded, apiaries } = useApiaries();
  const bottom = insets.bottom + TAB_BAR_CLEARANCE;
  const add = () => router.push('/apiaries/new');

  if (!loaded) return <View style={styles.screen} />;

  if (apiaries.length === 0) {
    return (
      <View
        style={[styles.screen, styles.center, { paddingTop: headerHeight, paddingBottom: bottom }]}
      >
        <EmptyState
          icon="beehive-outline"
          title={t('apiary.list.emptyTitle')}
          message={t('apiary.list.emptyMessage')}
          actionLabel={t('apiary.list.add')}
          onAction={add}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={apiaries}
        keyExtractor={(apiary) => apiary.id}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + spacing.lg,
            paddingBottom: bottom + CONTROL_HEIGHT + spacing.lg,
          },
        ]}
        scrollIndicatorInsets={{ top: headerHeight, bottom }}
        ListHeaderComponent={
          <Text style={styles.count}>{t('apiary.list.count', { count: apiaries.length })}</Text>
        }
        ItemSeparatorComponent={Gap}
        renderItem={({ item }) => (
          <ApiaryCard
            name={item.name}
            hasLocation={item.latitude !== null}
            onPress={() => router.push({ pathname: '/apiaries/[id]', params: { id: item.id } })}
          />
        )}
      />
      <View pointerEvents="box-none" style={[styles.actions, { bottom: bottom - spacing.sm }]}>
        <Button
          variant="secondary"
          icon="qrcode-scan"
          label={t('scanner.open')}
          onPress={() => router.push('/scanner')}
        />
        <FloatingButton label={t('apiary.list.add')} icon="plus" onPress={add} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { paddingHorizontal: spacing.screen },
  count: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md },
  // Arılıklar ayrı kartlar (tasarım v2).
  gap: { height: spacing.md },
  // Büyük yazıda iki düğme yan yana sığmazsa alt alta geçer.
  actions: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
