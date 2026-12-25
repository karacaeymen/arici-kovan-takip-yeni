import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatCalendarDate } from '../../../../lib/format';
import { colors, radius, spacing, typography } from '../../../../theme';

// Zaman çizelgesindeki bir olayın ortak satırı (TODO.md T3.6): solda tür simgesi, sağda başlık,
// gün, ayrıntı satırları ve not. Her olay türünün bileşeni bu satırı kendi bilgisiyle doldurur.
// Satır ekran okuyucuya tek öğe olarak okunur; `footer` (ör. düğme) onun dışında, ayrı odaklanır.

export type TimelineIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface TimelineEntryProps {
  icon: TimelineIcon;
  title: string;
  /** Olay günü, `YYYY-MM-DD`. */
  date: string;
  /** Boş olanlar gösterilmez. */
  details?: readonly (string | null | false)[];
  notes?: string | null;
  /** Simgenin yerine (ör. kraliçe diski). */
  leading?: ReactNode;
  tone?: 'default' | 'warning';
  /** Satırın altında, ekran okuyucu grubunun dışında (ör. "Bitiş tarihini gir" düğmesi). */
  footer?: ReactNode;
}

export function TimelineEntry(props: TimelineEntryProps) {
  const details = (props.details ?? []).filter((line): line is string => Boolean(line));
  const date = formatCalendarDate(props.date);
  return (
    <View style={styles.card}>
      <View
        accessible
        accessibilityLabel={[props.title, date, ...details, props.notes].filter(Boolean).join(', ')}
        style={styles.row}
      >
        {props.leading ?? (
          <View style={[styles.icon, props.tone === 'warning' && styles.iconWarning]}>
            <MaterialCommunityIcons
              name={props.icon}
              size={24}
              color={props.tone === 'warning' ? colors.warning : colors.text}
            />
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.top}>
            <Text style={styles.title}>{props.title}</Text>
            <Text style={styles.date}>{date}</Text>
          </View>
          {details.map((line) => (
            <Text key={line} style={styles.detail}>
              {line}
            </Text>
          ))}
          {props.notes ? <Text style={styles.notes}>{props.notes}</Text> : null}
        </View>
      </View>
      {props.footer}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassCard,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  iconWarning: { backgroundColor: colors.warningBackground },
  body: { flex: 1, minWidth: 0, gap: spacing.xs },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { ...typography.bodyStrong, flex: 1, color: colors.text },
  date: { ...typography.caption, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  detail: { ...typography.body, color: colors.text },
  notes: { ...typography.caption, color: colors.textMuted },
});
