import { ListItem, type ListItemProps } from '../../../components/ui/ListItem/ListItem';

// Ayarlar menüsündeki tek satır: başlık, isteğe bağlı açıklama; basılınca bir ekrana gider ya da
// bir eylem yapar. `destructive` kırmızı yazılır; `tone="warning"` turuncu kenarlı (ör. senkron
// sorunu). Görünümü ortak `ListItem`'ın kart hâlidir (tasarım v2).

export interface SettingsMenuItemProps {
  title: string;
  icon?: ListItemProps['icon'];
  subtitle?: string | null;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
  tone?: ListItemProps['tone'];
}

export function SettingsMenuItem(props: SettingsMenuItemProps) {
  return <ListItem {...props} variant="card" />;
}
