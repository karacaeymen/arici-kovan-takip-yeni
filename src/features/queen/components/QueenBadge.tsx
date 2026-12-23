import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, fonts, radius } from '../../../theme';

// Kraliçe diski (TODO.md T2.5, docs/tasarim/MOBILE-DESIGN.md "Kraliçe"): işaret renginde daire,
// 2 px mürekkep kenarlı, içinde doğum yılının son iki hanesi. İşaretsiz ya da yılı bilinmeyen
// kraliçede kesik çizgili boş disk. Renk tek başına anlam taşımasın diye ekran okuyucuya renk
// ve yıl söylenir.

export type QueenBadgeColor = 'white' | 'yellow' | 'red' | 'green' | 'blue';

export interface QueenBadgeProps {
  /** Disk rengi; `null` = işaretsiz ya da yılı bilinmiyor. */
  color: QueenBadgeColor | null;
  /** Diskteki kısa yıl ("25"); bilinmiyorsa `null` ("?" yazılır). */
  yearLabel: string | null;
  /** Doğum yılı (ekran okuyucu için); bilinmiyorsa `null`. */
  birthYear: number | null;
  size?: 'md' | 'lg';
}

const FILL: Record<QueenBadgeColor, string> = {
  white: colors.queenWhite,
  yellow: colors.queenYellow,
  red: colors.queenRed,
  green: colors.queenGreen,
  blue: colors.queenBlue,
};

/** Açık zeminli disklerde koyu, koyu zeminlilerde beyaz yazı (tasarımdaki `.q-*`). */
const DARK_TEXT: ReadonlySet<QueenBadgeColor> = new Set(['white', 'yellow']);

export function QueenBadge({ color, yearLabel, birthYear, size = 'md' }: QueenBadgeProps) {
  const label =
    birthYear === null
      ? t('queen.badge.unknown')
      : color === null
        ? t('queen.badge.unmarkedYear', { year: birthYear })
        : t('queen.badge.marked', { color: t(`queen.color.${color}`), year: birthYear });
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[
        styles.disc,
        size === 'lg' && styles.large,
        color === null ? styles.none : { backgroundColor: FILL[color] },
      ]}
    >
      <Text
        style={[
          styles.text,
          size === 'lg' && styles.largeText,
          color === null
            ? styles.noneText
            : { color: DARK_TEXT.has(color) ? colors.text : colors.onSecondary },
        ]}
      >
        {yearLabel ?? '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Büyük disk (tasarım v5): kraliçe ekranında, altıgenin içinde yılın okunacağı kadar iri.
  large: { width: 76, height: 76, borderWidth: 3 },
  none: { borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: 'transparent' },
  text: { fontFamily: fonts.display, fontSize: 16, lineHeight: 20, fontVariant: ['tabular-nums'] },
  largeText: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  noneText: { color: colors.textMuted },
});
