import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';
import { ApiaryCard } from '../components/ApiaryCard';
import { useApiaries } from '../hooks/useApiaries';

/** Arılıklar sekmesi (TODO.md T2.2): işletmenin arılıkları; altta "Arılık ekle". */
export function ApiaryListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { loaded, apiaries } = useApiaries();
  const add = () => router.push('/apiaries/new');

  if (!loaded) return <View style={styles.screen} />;

  if (apiaries.length === 0) {
    return (
      <View style={[styles.screen, styles.center]}>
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
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <Text style={styles.count}>{t('apiary.list.count', { count: apiaries.length })}</Text>
        }
        renderItem={({ item, index }) => (
          <View
            style={[
              styles.item,
              index === 0 && styles.first,
              index === apiaries.length - 1 && styles.last,
            ]}
          >
            <ApiaryCard
              name={item.name}
              hasLocation={item.latitude !== null}
              onPress={() => router.push({ pathname: '/apiaries/[id]', params: { id: item.id } })}
            />
          </View>
        )}
      />
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button label={t('apiary.list.add')} icon="plus" onPress={add} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen },
  count: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md },
  // Liste grubu: beyaz zemin, ince kenar, yuvarlak köşe; satırlar arasında ince çizgi.
  item: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  dock: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
