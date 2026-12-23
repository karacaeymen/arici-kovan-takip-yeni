import { SegmentedChoice } from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import { t } from '../../../i18n';

// Etiket düzeni seçici (TODO.md T2.7): büyük (sayfada 8) ya da küçük (sayfada 21) etiket.

export type LabelLayoutValue = 'large' | 'small';

export interface LabelLayoutPickerProps {
  value: LabelLayoutValue;
  onChange: (value: LabelLayoutValue) => void;
  disabled?: boolean;
}

export function LabelLayoutPicker({ value, onChange, disabled }: LabelLayoutPickerProps) {
  return (
    <SegmentedChoice
      label={t('hive.qr.layout')}
      options={[
        { value: 'large', label: t('hive.qr.layoutLarge') },
        { value: 'small', label: t('hive.qr.layoutSmall') },
      ]}
      value={value}
      onChange={(next) => {
        if (next) onChange(next);
      }}
      disabled={disabled}
    />
  );
}
