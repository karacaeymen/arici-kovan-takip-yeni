import { Stepper } from '../../../components/ui/Stepper/Stepper';

// Saat satırı (TODO.md T5.4): – ve + saati yarım saat kaydırır; eldivenle, klavyesiz.

const STEP_MINUTES = 30;

export interface TimeStepperProps {
  label: string;
  /** `SS:DD` */
  time: string;
  /** Kaydırılacak dakika (geri için eksi). */
  onShift: (minutes: number) => void;
}

export function TimeStepper({ label, time, onShift }: TimeStepperProps) {
  // Sayaç şimdiki saate göre farkı sayar (0 = şimdi); gece yarısında durmaz.
  return (
    <Stepper
      label={label}
      value={0}
      valueText={time}
      min={-STEP_MINUTES}
      max={STEP_MINUTES}
      step={STEP_MINUTES}
      onChange={onShift}
    />
  );
}
