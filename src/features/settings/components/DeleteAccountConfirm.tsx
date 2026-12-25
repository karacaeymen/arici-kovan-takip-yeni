import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { FieldMessage } from '../../../components/ui/TextField/FieldMessage';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Hesap silmenin onay adımı (TODO.md T6.5): kullanıcı onay sözcüğünü ("SİL") yazmadan kırmızı
// düğme basılamaz. Silme sürerken alan ve düğmeler kilitlenir, düğmede dönen gösterge görünür.

export interface DeleteAccountConfirmProps {
  onConfirm: () => void;
  onCancel: () => void;
  deleting: boolean;
  /** Son denemenin hata metni (çevrilmiş); yoksa `null`. */
  error?: string | null;
}

/**
 * Büyük/küçük harf ve boşluk fark etmez; Türkçe olmayan klavyede yazılan "SIL" de kabul edilir
 * (İ, I ve ı aynı sayılır).
 */
export function matchesConfirmWord(input: string, word: string): boolean {
  const normalize = (text: string) => text.trim().replace(/[İIı]/g, 'i').toLowerCase();
  return normalize(input).length > 0 && normalize(input) === normalize(word);
}

export function DeleteAccountConfirm({
  onConfirm,
  onCancel,
  deleting,
  error,
}: DeleteAccountConfirmProps) {
  const [typed, setTyped] = useState('');
  const word = t('settings.deleteAccount.confirmWord');
  const confirmed = matchesConfirmWord(typed, word);

  return (
    <View style={styles.container}>
      <TextField
        label={t('settings.deleteAccount.confirmLabel', { word })}
        value={typed}
        onChangeText={setTyped}
        hint={t('settings.deleteAccount.confirmHint')}
        editable={!deleting}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={20}
      />
      <Button
        variant="danger"
        icon="delete-forever-outline"
        label={t('settings.deleteAccount.submit')}
        onPress={onConfirm}
        disabled={!confirmed}
        loading={deleting}
      />
      {deleting ? (
        <Text accessibilityLiveRegion="polite" style={styles.progress}>
          {t('settings.deleteAccount.deleting')}
        </Text>
      ) : (
        <FieldMessage error={error} />
      )}
      <Button variant="text" label={t('common.cancel')} onPress={onCancel} disabled={deleting} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  progress: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
});
