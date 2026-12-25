import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { NotificationToggleRow } from '../components/NotificationToggleRow';
import { QuietHoursPicker } from '../components/QuietHoursPicker';
import { TimeStepper } from '../components/TimeStepper';
import { useNotificationSettings } from '../hooks/useNotificationSettings';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const notificationSettingsTitle = () => t('settings.notifications.title');

/**
 * Bildirim ayarları (TODO.md T5.4): görev hatırlatmaları, saati ve sessiz saatler. Telefonun
 * bildirim izni ayrı bir karttır; izin yoksa ayar açık olsa da hatırlatma gelmez.
 */
export function NotificationSettingsScreen() {
  const insets = useSafeAreaInsets();
  const view = useNotificationSettings();
  const { settings, permission, effectiveTime } = view;

  if (!settings) {
    return (
      <View style={[styles.screen, styles.content]}>
        {view.loadFailed ? (
          <>
            <Text accessibilityRole="alert" style={styles.error}>
              {t('settings.notifications.loadFailed')}
            </Text>
            <Button label={t('common.retry')} onPress={() => void view.reload()} />
          </>
        ) : null}
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.screen }]}
    >
      {permission && !permission.granted ? (
        <Card tone="warning">
          <Text accessibilityRole="header" style={styles.cardTitle}>
            {t('settings.notifications.permissionTitle')}
          </Text>
          <Text style={styles.body}>
            {settings.taskReminders
              ? t('settings.notifications.permissionRemindersOn')
              : t('settings.notifications.permissionRemindersOff')}
          </Text>
          <Button
            icon={permission.canAskAgain ? 'bell-outline' : 'cog-outline'}
            label={
              permission.canAskAgain
                ? t('settings.notifications.allow')
                : t('settings.notifications.openSettings')
            }
            onPress={() => void view.askPermission()}
          />
        </Card>
      ) : null}
      {view.saveFailed ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {t('settings.notifications.saveFailed')}
        </Text>
      ) : null}
      <Card>
        <NotificationToggleRow
          label={t('settings.notifications.reminders')}
          hint={t('settings.notifications.remindersHint')}
          value={settings.taskReminders}
          onChange={(value) => void view.setTaskReminders(value)}
        />
        {settings.taskReminders ? (
          <TimeStepper
            label={t('settings.notifications.reminderTime')}
            time={settings.reminderTime}
            onShift={(minutes) => void view.shiftReminderTime(minutes)}
          />
        ) : null}
        {settings.taskReminders && effectiveTime !== settings.reminderTime ? (
          <Text accessibilityLiveRegion="polite" style={styles.shifted}>
            {t('settings.notifications.shifted', { time: effectiveTime })}
          </Text>
        ) : null}
      </Card>
      {settings.taskReminders ? (
        <QuietHoursPicker
          value={settings.quietHours}
          onToggle={(enabled) => void view.setQuietHoursEnabled(enabled)}
          onShift={(edge, minutes) => void view.shiftQuietHours(edge, minutes)}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen, gap: spacing.lg },
  cardTitle: { ...typography.subtitle, color: colors.text },
  body: { ...typography.body, color: colors.text },
  shifted: { ...typography.bodyStrong, color: colors.text },
  error: { ...typography.captionStrong, color: colors.danger },
});
