import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';

// Denetim notu (TODO.md T3.1): serbest metin; telefon destekliyorsa mikrofonla yazılır.

export interface NotesSectionProps {
  value: string;
  error: 'too_long' | null;
  onChange: (text: string) => void;
  dictation?: FieldDictation;
}

export function NotesSection({ value, error, onChange, dictation }: NotesSectionProps) {
  return (
    <TextField
      label={t('inspection.notes.label')}
      placeholder={t('inspection.notes.placeholder')}
      {...dictationFieldProps(dictation, t('inspection.notes.hint'))}
      value={value}
      onChangeText={onChange}
      error={error ? t(`inspection.errors.notes_${error}`) : null}
    />
  );
}
