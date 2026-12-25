import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../../components/ui/AppText/AppText';
import type { IconName } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { t, type TranslationKey } from '../../../i18n';
import { colors, spacing } from '../../../theme';
import { DeleteAccountConfirm } from '../components/DeleteAccountConfirm';
import { useDeleteAccount } from '../hooks/useDeleteAccount';
import { useSyncStatus } from '../hooks/useSyncStatus';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const deleteAccountTitle = () => t('settings.deleteAccount.title');

const DELETED_ITEMS: readonly { icon: IconName; text: TranslationKey }[] = [
  { icon: 'map-marker-outline', text: 'settings.deleteAccount.itemApiaries' },
  { icon: 'beehive-outline', text: 'settings.deleteAccount.itemHives' },
  { icon: 'clipboard-text-outline', text: 'settings.deleteAccount.itemRecords' },
];

/**
 * Hesap silme (TODO.md T6.5, KVKK): neyin silineceğini anlatır, gönderilmemiş kayıt varsa
 * kaybolacağını söyler ve onay sözcüğü yazılınca hesabı siler. Başarıda oturum kapanır; oturum
 * kapısı giriş ekranına götürür.
 */
export function DeleteAccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { pendingCount } = useSyncStatus();
  const deletion = useDeleteAccount();

  const confirm = async () => {
    if (await deletion.deleteAccount()) {
      Alert.alert(t('settings.deleteAccount.doneTitle'), t('settings.deleteAccount.doneMessage'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.screen }]}
        keyboardShouldPersistTaps="handled"
      >
        <AppText variant="heading" header>
          {t('settings.deleteAccount.heading')}
        </AppText>
        <AppText>{t('settings.deleteAccount.intro')}</AppText>
        <Card>
          {DELETED_ITEMS.map((item) => (
            <View key={item.text} style={styles.row}>
              <MaterialCommunityIcons name={item.icon} size={24} color={colors.danger} />
              <View style={styles.rowText}>
                <AppText>{t(item.text)}</AppText>
              </View>
            </View>
          ))}
        </Card>
        <AppText variant="bodyStrong" tone="danger">
          {t('settings.deleteAccount.irreversible')}
        </AppText>
        {pendingCount > 0 ? (
          <Card tone="warning">
            <View style={styles.row}>
              <MaterialCommunityIcons name="alert-outline" size={24} color={colors.warning} />
              <View style={styles.rowText}>
                <AppText variant="bodyStrong" tone="warning">
                  {t('settings.deleteAccount.pendingWarning', { count: pendingCount })}
                </AppText>
              </View>
            </View>
          </Card>
        ) : null}
        <DeleteAccountConfirm
          onConfirm={() => void confirm()}
          onCancel={() => router.back()}
          deleting={deletion.deleting}
          error={deletion.error ? t(`settings.deleteAccount.errors.${deletion.error}`) : null}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen, gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  rowText: { flex: 1 },
});
