import { useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t } from '../../../i18n';
import { colors, spacing, TAB_BAR_CLEARANCE, typography } from '../../../theme';
import { SettingsMenuItem } from '../components/SettingsMenuItem';
import { useAccount } from '../hooks/useAccount';
import { useNotificationSettings } from '../hooks/useNotificationSettings';
import { useSyncStatus } from '../hooks/useSyncStatus';

// Ayarlar sekmesinin iskeleti (TODO.md T1.9). Abonelik (T6.3) ve hukuki metinler (T6.4)
// kendi görevlerinde eklenecek.

export function SettingsScreen() {
  const router = useRouter();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const insets = useSafeAreaInsets();
  const sync = useSyncStatus();
  const account = useAccount();
  const notifications = useNotificationSettings();

  const confirmSignOut = () =>
    Alert.alert(t('settings.signOutConfirmTitle'), t('settings.signOutConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.signOut'), style: 'destructive', onPress: () => void account.signOut() },
    ]);

  const syncSubtitle =
    sync.pendingCount > 0
      ? `${t(`sync.status.${sync.status}`)} · ${t('sync.banner.pendingCount', { count: sync.pendingCount })}`
      : t(`sync.status.${sync.status}`);
  const syncHealthy = sync.status === 'idle' || sync.status === 'syncing';

  const remindersOn = notifications.settings?.taskReminders === true;
  const remindersBlocked = remindersOn && notifications.permission?.granted === false;
  const notificationsSubtitle = !notifications.settings
    ? null
    : !remindersOn
      ? t('settings.notifications.menuOff')
      : remindersBlocked
        ? t('settings.notifications.menuNoPermission')
        : t('settings.notifications.menuOn', { time: notifications.effectiveTime });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: headerHeight + spacing.lg, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
      ]}
    >
      <View style={styles.section}>
        <SettingsMenuItem
          icon={syncHealthy ? 'sync' : 'sync-alert'}
          title={t('settings.syncStatus')}
          subtitle={syncSubtitle}
          onPress={() => router.push('/settings/sync-status')}
          tone={syncHealthy ? 'default' : 'warning'}
        />
        <SettingsMenuItem
          icon={remindersBlocked ? 'bell-off-outline' : 'bell-outline'}
          title={t('settings.notifications.title')}
          subtitle={notificationsSubtitle}
          onPress={() => router.push('/settings/notifications')}
          tone={remindersBlocked ? 'warning' : 'default'}
        />
        <SettingsMenuItem
          icon="file-export-outline"
          title={t('settings.exportData')}
          subtitle={t('settings.exportDataSubtitle')}
          onPress={() => router.push('/settings/export-data')}
        />
      </View>

      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {t('settings.account')}
      </Text>
      <View style={styles.section}>
        {account.email ? (
          <ListItem
            icon="email-outline"
            title={t('settings.signedInAs')}
            subtitle={account.email}
            variant="card"
          />
        ) : null}
        <Button
          variant="danger"
          icon="logout"
          label={t('settings.signOut')}
          onPress={confirmSignOut}
          disabled={account.signingOut}
        />
      </View>
      {account.failed ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {t('settings.signOutFailed')}
        </Text>
      ) : null}
      <SettingsMenuItem
        icon="account-remove-outline"
        title={t('settings.deleteAccount.menu')}
        subtitle={t('settings.deleteAccount.menuSubtitle')}
        onPress={() => router.push('/settings/delete-account')}
        destructive
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { paddingHorizontal: spacing.screen, gap: spacing.md },
  // Satırlar ayrı kartlar (tasarım v2).
  section: { gap: spacing.sm },
  sectionTitle: { ...typography.heading, color: colors.text, marginTop: spacing.md },
  error: { ...typography.captionStrong, color: colors.danger },
});
