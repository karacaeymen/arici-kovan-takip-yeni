import { TextField } from '../../../components/ui/TextField/TextField';

// İşletme ve arılık adı girişi: ortak saha yazı alanı, kelime başları büyük harfle.

export interface NameFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: () => void;
  error?: string | null;
  editable?: boolean;
  maxLength?: number;
}

export function NameField(props: NameFieldProps) {
  return <TextField {...props} autoCapitalize="words" />;
}
