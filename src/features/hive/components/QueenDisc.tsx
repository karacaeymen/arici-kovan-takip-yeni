import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '../../../theme';

// Kovan detayındaki küçük kraliçe diski (TODO.md T3.6): işaret renginde daire, içinde doğum
// yılının son iki hanesi; işaretsizse kesik çizgili boş disk. Kraliçe ekranındaki `QueenBadge`
// başka feature'da olduğu için burada yalın bir kopyası var. Anlamı yanındaki metin taşır;
// disk ekran okuyucudan gizlidir.

export type QueenDiscColor = 'white' | 'yellow' | 'red' | 'green' | 'blue';

const FILL: Record<QueenDiscColor, string> = {
  white: colors.queenWhite,
  yellow: colors.queenYellow,
  red: colors.queenRed,
  green: colors.queenGreen,
  blue: colors.queenBlue,
};
const DARK_TEXT: ReadonlySet<QueenDiscColor> = new Set(['white', 'yellow']);

export interface QueenDiscProps {
  color: QueenDiscColor | null;
  yearLabel: string | null;
}

export function QueenDisc({ color, yearLabel }: QueenDiscProps) {
  return (
    <View
      testID="queen-disc"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.disc, color === null ? styles.none : { backgroundColor: FILL[color] }]}
    >
      <Text
        style={[
          styles.text,
          {
            color:
              color === null
                ? colors.textMuted
                : DARK_TEXT.has(color)
                  ? colors.text
                  : colors.onSecondary,
          },
        ]}
      >
        {yearLabel ?? '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  none: { borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: 'transparent' },
  text: { fontFamily: fonts.display, fontSize: 16, lineHeight: 20, fontVariant: ['tabular-nums'] },
});
