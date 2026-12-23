import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { Hexagon } from '../../../components/ui/Hexagon/Hexagon';
import { Wobble } from '../../../components/ui/Motion/Wobble';
import { colors } from '../../../theme';

import { QueenBadge, type QueenBadgeProps } from './QueenBadge';

// Şu anki kraliçenin büyük diski (tasarım v5 "Petek ve cam"): açık bal altıgenin içinde disk,
// üstünde hafifçe sallanan bal rengi taç. Taç süstür; anlamı diskin ekran okuyucu etiketi taşır.

export function QueenCrest(props: Omit<QueenBadgeProps, 'size'>) {
  return (
    <Hexagon size={112} height={129} fill={colors.honeyTint}>
      <View
        style={styles.crown}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Wobble>
          <MaterialCommunityIcons name="crown" size={34} color={colors.primary} />
        </Wobble>
      </View>
      <View style={styles.disc}>
        <QueenBadge {...props} size="lg" />
      </View>
    </Hexagon>
  );
}

const styles = StyleSheet.create({
  crown: { position: 'absolute', top: 0 },
  disc: { marginTop: 22 },
});
