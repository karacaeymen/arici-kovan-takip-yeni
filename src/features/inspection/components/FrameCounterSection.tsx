import { StyleSheet, Text, View } from 'react-native';

import { Stepper } from '../../../components/ui/Stepper/Stepper';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Çerçeve sayaçları (TODO.md T3.1): arılı, yavrulu ve ballı çerçeve. Boş bırakılabilir.

export interface FrameCounterSectionProps {
  beeFrames: number | null;
  broodFrames: number | null;
  honeyFrames: number | null;
  onChange: (patch: { beeFrames?: number; broodFrames?: number; honeyFrames?: number }) => void;
}

const MAX_FRAMES = 40;

export function FrameCounterSection(props: FrameCounterSectionProps) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('inspection.frames.title')}
      </Text>
      <Stepper
        label={t('inspection.frames.bee')}
        value={props.beeFrames}
        max={MAX_FRAMES}
        onChange={(beeFrames) => props.onChange({ beeFrames })}
      />
      <Stepper
        label={t('inspection.frames.brood')}
        value={props.broodFrames}
        max={MAX_FRAMES}
        onChange={(broodFrames) => props.onChange({ broodFrames })}
      />
      <Stepper
        label={t('inspection.frames.honey')}
        value={props.honeyFrames}
        max={MAX_FRAMES}
        onChange={(honeyFrames) => props.onChange({ honeyFrames })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  title: { ...typography.subtitle, color: colors.text },
});
