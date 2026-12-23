import { StyleSheet, Text, View } from 'react-native';

import { Button, type IconName } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Kovan detayındaki hızlı işlemler (TODO.md T3.6): iki sütunlu düğme ızgarası. Hangi ekranın
// açılacağına ekran karar verir; bileşen yalnızca seçilen işlemi bildirir.

export type HiveQuickAction =
  'inspect' | 'treat' | 'feed' | 'harvest' | 'relocate' | 'qr' | 'queen';

const ACTIONS: readonly { action: HiveQuickAction; icon: IconName }[] = [
  { action: 'inspect', icon: 'clipboard-check-outline' },
  { action: 'treat', icon: 'medical-bag' },
  { action: 'feed', icon: 'cup-water' },
  { action: 'harvest', icon: 'beehive-outline' },
  { action: 'relocate', icon: 'truck-outline' },
  { action: 'qr', icon: 'qrcode' },
  { action: 'queen', icon: 'crown-outline' },
];

export interface HiveQuickActionsProps {
  onAction: (action: HiveQuickAction) => void;
}

export function HiveQuickActions({ onAction }: HiveQuickActionsProps) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('hive.detail.actionsTitle')}
      </Text>
      <View style={styles.grid}>
        {ACTIONS.map(({ action, icon }) => (
          <View key={action} style={styles.cell}>
            <Button
              label={t(`hive.detail.actions.${action}`)}
              icon={icon}
              variant="secondary"
              onPress={() => onAction(action)}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  title: { ...typography.heading, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  // İki sütun: aradaki boşluğun yarısı her hücreden düşülür.
  cell: { flexBasis: '47%', flexGrow: 1 },
});
