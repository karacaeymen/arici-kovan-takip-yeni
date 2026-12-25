import { StyleSheet, Text } from 'react-native';

import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { colors, typography } from '../../../theme';

import { NotificationToggleRow } from './NotificationToggleRow';
import { TimeStepper } from './TimeStepper';

// Sessiz saatler (TODO.md T5.4): aç/kapat, açıkken başlangıç ve bitiş saati.

export interface QuietHoursPickerProps {
  /** `null`: sessiz saatler kapalı. */
  value: { start: string; end: string } | null;
  onToggle: (enabled: boolean) => void;
  onShift: (edge: 'start' | 'end', minutes: number) => void;
}

export function QuietHoursPicker({ value, onToggle, onShift }: QuietHoursPickerProps) {
  return (
    <Card>
      <NotificationToggleRow
        label={t('settings.notifications.quietHours')}
        hint={t('settings.notifications.quietHoursHint')}
        value={value !== null}
        onChange={onToggle}
      />
      {value ? (
        <>
          <TimeStepper
            label={t('settings.notifications.quietStart')}
            time={value.start}
            onShift={(minutes) => onShift('start', minutes)}
          />
          <TimeStepper
            label={t('settings.notifications.quietEnd')}
            time={value.end}
            onShift={(minutes) => onShift('end', minutes)}
          />
          {value.start === value.end ? (
            <Text style={styles.note}>{t('settings.notifications.quietSame')}</Text>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  note: { ...typography.captionStrong, color: colors.text },
});
