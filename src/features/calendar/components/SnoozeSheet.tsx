import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t, type TranslationKey } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';

// Erteleme paneli (TODO.md T4.7): seçenekler ve görevin yeni günü. Günleri servis hesaplar.

export interface SnoozeSheetProps {
  visible: boolean;
  options: readonly { days: number; date: string }[];
  onSelect: (days: number) => void;
  onClose: () => void;
}

export function SnoozeSheet({ visible, options, onSelect, onClose }: SnoozeSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('calendar.snooze.title')}>
      {options.map(({ days, date }) => (
        <ListItem
          key={days}
          variant="card"
          icon="clock-outline"
          title={t(`calendar.snooze.days${days}` as TranslationKey)}
          value={formatCalendarDate(date)}
          onPress={() => onSelect(days)}
        />
      ))}
    </BottomSheet>
  );
}
