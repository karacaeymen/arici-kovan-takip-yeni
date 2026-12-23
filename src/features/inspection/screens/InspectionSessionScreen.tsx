import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { FrameCounterSection } from '../components/FrameCounterSection';
import { NotesSection } from '../components/NotesSection';
import { QueenStatusSection } from '../components/QueenStatusSection';
import { SessionHiveNavigator } from '../components/SessionHiveNavigator';
import { SessionProgressBar } from '../components/SessionProgressBar';
import { VarroaCalculatorSection } from '../components/VarroaCalculatorSection';
import { useInspectionSession } from '../hooks/useInspectionSession';

export const inspectionSessionTitle = () => t('inspection.session.title');

/**
 * Toplu denetim (TODO.md T3.2): arılığın kovanları sırayla denetlenir ya da atlanır; QR ile istenen
 * kovana geçilir. Oturum durumu serviste saklanır, uygulama kapanıp açılınca kaldığı kovandan sürer.
 */
export function InspectionSessionScreen(params: { apiaryId?: string; hiveId?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const view = useInspectionSession(params);
  const { form, session, progress } = view;
  const { values, errors } = form;

  const notice = view.notice ? (
    <View accessibilityRole="alert" style={styles.notice}>
      <Text style={styles.noticeText}>{t(`inspection.session.notices.${view.notice}`)}</Text>
      <Button variant="text" label={t('inspection.session.dismiss')} onPress={view.dismissNotice} />
    </View>
  ) : null;

  if (!view.ready || (session && !form.loaded)) return <View style={styles.screen} />;
  if (!session || !progress || !form.hive) {
    return (
      <View style={[styles.screen, styles.center]}>
        {notice}
        <EmptyState
          icon="clipboard-text-off-outline"
          title={t('inspection.session.emptyTitle')}
          message={t('inspection.session.emptyMessage')}
        />
      </View>
    );
  }

  const showSummary = () => {
    view.finish();
    router.push('/inspections/summary');
  };
  const formError = form.failed
    ? t('inspection.errors.unknown')
    : errors.form
      ? t('inspection.errors.form_empty')
      : null;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SessionProgressBar done={progress.done} total={progress.total} />
        {notice}
        <SessionHiveNavigator
          number={form.hive.number}
          position={progress.position}
          total={progress.total}
          status={view.currentResult?.status ?? null}
          onPrevious={view.previous}
          onNext={view.next}
          onSkip={view.skip}
          onScan={() => router.push({ pathname: '/scanner', params: { purpose: 'session' } })}
        />
        {view.currentResult?.status === 'inspected' ? (
          <Text style={styles.muted}>{t('inspection.session.alreadyInspected')}</Text>
        ) : null}
        <FrameCounterSection
          beeFrames={values.beeFrames}
          broodFrames={values.broodFrames}
          honeyFrames={values.honeyFrames}
          onChange={form.change}
        />
        <QueenStatusSection
          queenStatus={values.queenStatus}
          temperament={values.temperament}
          onQueenStatusChange={(queenStatus) => form.change({ queenStatus })}
          onTemperamentChange={(temperament) => form.change({ temperament })}
        />
        <VarroaCalculatorSection
          method={values.varroaMethod}
          miteCount={values.varroaMiteCount}
          sampleSize={values.varroaSampleSize}
          errors={{ miteCount: errors.varroaMiteCount, sampleSize: errors.varroaSampleSize }}
          summary={form.varroa}
          onMethodChange={form.setVarroaMethod}
          onMiteCountChange={(varroaMiteCount) => form.change({ varroaMiteCount })}
          onSampleSizeChange={(varroaSampleSize) => form.change({ varroaSampleSize })}
        />
        <NotesSection
          value={values.notes}
          error={errors.notes ?? null}
          onChange={form.setNotes}
          dictation={form.dictation}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {formError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {formError}
          </Text>
        ) : null}
        {view.allDone ? <Text style={styles.done}>{t('inspection.session.allDone')}</Text> : null}
        <Button label={t('inspection.session.save')} icon="check" onPress={form.submit} />
        <Button
          variant={view.allDone ? 'primary' : 'text'}
          icon="clipboard-list-outline"
          label={t('inspection.session.finish')}
          onPress={showSummary}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center', padding: spacing.screen, gap: spacing.lg },
  content: { padding: spacing.screen, gap: spacing.xxl },
  muted: { ...typography.body, color: colors.textMuted },
  notice: { gap: spacing.xs, padding: spacing.md, backgroundColor: colors.warningBackground },
  noticeText: { ...typography.body, color: colors.text },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
  done: { ...typography.bodyStrong, color: colors.success },
});
