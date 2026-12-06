import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';
import { QueenCurrentCard } from '../components/QueenCurrentCard';
import { QueenForm } from '../components/QueenForm';
import { QueenHistoryItem } from '../components/QueenHistoryItem';
import { useQueenForm } from '../hooks/useQueenForm';
import { useQueenHistory } from '../hooks/useQueenHistory';

/** Ekran başlığı, kovan yüklenmeden önce (rota düzeni `i18n`'i import edemediği için buradan). */
export const queenHistoryTitle = () => t('queen.current.section');

/**
 * Kovanın kraliçesi ve kraliçe geçmişi (TODO.md T2.5). Ekleme / değiştirme formu aynı ekranda
 * açılır; kaydedince geçmiş görünümüne dönülür.
 */
export function QueenHistoryScreen({ hiveId }: { hiveId: string }) {
  const history = useQueenHistory(hiveId);
  const form = useQueenForm(history.hive);

  if (!history.loaded) return <View style={styles.screen} />;
  if (!history.hive) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="beehive-off-outline"
          title={t('queen.notFoundTitle')}
          message={t('queen.notFoundMessage')}
        />
      </View>
    );
  }

  const title = (
    <Stack.Screen options={{ title: t('queen.title', { number: history.hive.number }) }} />
  );

  if (form.open) {
    return (
      <>
        {title}
        <QueenForm
          {...form}
          hasCurrent={history.current !== null}
          thisYearColor={history.thisYearColor}
          onSubmit={form.submit}
          onCancel={form.cancel}
        />
      </>
    );
  }

  return (
    <View style={styles.screen}>
      {title}
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.section}>
          {t('queen.current.section')}
        </Text>
        <QueenCurrentCard
          current={history.current}
          endSheetVisible={history.endSheetVisible}
          failed={history.failed}
          onAdd={form.start}
          onOpenEnd={history.openEndSheet}
          onCloseEnd={history.closeEndSheet}
          onEnd={history.endCurrent}
        />
        {history.past.length > 0 ? (
          <>
            <Text accessibilityRole="header" style={styles.section}>
              {t('queen.past.section')}
            </Text>
            <View style={styles.list}>
              {history.past.map((item) => (
                <QueenHistoryItem key={item.queen.id} data={item} />
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.sm },
  section: { ...typography.label, color: colors.textMuted, marginTop: spacing.lg },
  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
    gap: 1,
    backgroundColor: colors.border,
  },
});
