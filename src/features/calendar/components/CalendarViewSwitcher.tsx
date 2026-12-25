import { StyleSheet, View } from 'react-native';

import { Chip } from '../../../components/ui/Chip/Chip';
import { t } from '../../../i18n';
import { spacing } from '../../../theme';

import type { CalendarView } from './calendarTexts';

// Takvim görünümü seçimi (TODO.md T4.7): gün, hafta, ay, yıl. Dördü tek satıra sığsın diye
// `SegmentedChoice` (dört seçenekte iki satır) yerine `Chip`; büyük yazıda alt satıra geçer.

const VIEWS: readonly CalendarView[] = ['day', 'week', 'month', 'year'];

export interface CalendarViewSwitcherProps {
  view: CalendarView;
  onChange: (view: CalendarView) => void;
}

export function CalendarViewSwitcher({ view, onChange }: CalendarViewSwitcherProps) {
  return (
    <View style={styles.row}>
      {VIEWS.map((option) => (
        <Chip
          key={option}
          label={t(`calendar.views.${option}`)}
          selected={option === view}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.xs },
});
