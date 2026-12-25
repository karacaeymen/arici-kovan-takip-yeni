import { Text } from 'react-native';

import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HiveTimelineList, type TimelineListEvent } from './HiveTimelineList';

const queen = {
  birthYear: 2023,
  origin: 'unknown' as const,
  endReason: 'died' as const,
  notes: null,
};

const EVENTS: TimelineListEvent[] = [
  {
    kind: 'feeding',
    id: 'f',
    date: '2026-06-07',
    record: { feedType: 'fondant', amount: 1, unit: 'kg', notes: null },
  },
  { kind: 'queenEnded', id: 'qe', date: '2026-06-06', record: queen },
  {
    kind: 'queenIntroduced',
    id: 'qi',
    date: '2026-06-05',
    record: queen,
    color: 'red',
    yearLabel: '23',
  },
  {
    kind: 'inspection',
    id: 'i',
    date: '2026-06-04',
    record: {
      beeFrames: 3,
      broodFrames: null,
      honeyFrames: null,
      queenStatus: null,
      temperament: null,
      varroaMiteCount: null,
      notes: null,
    },
  },
  {
    kind: 'relocation',
    id: 'r',
    date: '2026-06-03',
    record: { notes: null },
    fromName: 'Ova',
    toName: 'Yayla',
  },
  {
    kind: 'treatment',
    id: 't',
    date: '2026-06-02',
    record: {
      id: 'treat-1',
      productCode: 'Apivar',
      startedOn: '2026-06-02',
      endedOn: null,
      dose: null,
      notes: null,
    },
    withdrawalEndsOn: null,
  },
  {
    kind: 'harvest',
    id: 'h',
    date: '2026-06-01',
    record: { frameCount: 2, weightKg: null, withdrawalWarningAcknowledged: false, notes: null },
  },
];

describe('HiveTimelineList', () => {
  it('her olay türünü kendi bileşeniyle, verilen sırada çizer', async () => {
    await renderWithProviders(<HiveTimelineList events={EVENTS} header={<Text>Başlık</Text>} />);
    expect(screen.getByText('Başlık')).toBeOnTheScreen();
    const titles = [
      'Besleme',
      'Kraliçe ayrıldı',
      'Kraliçe verildi',
      'Denetim',
      'Taşındı',
      'İlaçlama: Apivar',
      'Bal sağımı',
    ];
    for (const title of titles) expect(screen.getByText(title)).toBeOnTheScreen();
    expect(screen.getByText('Ova → Yayla')).toBeOnTheScreen();
  });

  it('süren ilaçlamanın bitiş düğmesi ilaçlamanın kimliğini iletir', async () => {
    const onEnterTreatmentEnd = jest.fn();
    await renderWithProviders(
      <HiveTimelineList
        events={EVENTS}
        header={<Text>Başlık</Text>}
        onEnterTreatmentEnd={onEnterTreatmentEnd}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Bitiş tarihini gir' }));
    expect(onEnterTreatmentEnd).toHaveBeenCalledWith('treat-1');
  });

  it('olay yoksa boş durumu gösterir', async () => {
    await renderWithProviders(<HiveTimelineList events={[]} header={<Text>Başlık</Text>} />);
    expect(screen.getByText('Henüz kayıt yok')).toBeOnTheScreen();
  });
});
