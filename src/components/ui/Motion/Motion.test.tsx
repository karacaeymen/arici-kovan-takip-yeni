import { AccessibilityInfo, Text } from 'react-native';

import { act, renderWithProviders, screen } from '@/test-utils/render';

import { FlyingBee } from '../Bee/FlyingBee';
import { HoneycombBackdrop } from '../HoneycombBackdrop/HoneycombBackdrop';
import { Bob } from './Bob';
import { Enter } from './Enter';
import { Pop } from './Pop';
import { Pulse } from './Pulse';
import { Spin } from './Spin';
import { Wobble } from './Wobble';

function Scene({ active = false }: { active?: boolean }) {
  return (
    <>
      <HoneycombBackdrop />
      <FlyingBee />
      <Enter>
        <Text>giriş</Text>
      </Enter>
      <Bob>
        <Text>süzülme</Text>
      </Bob>
      <Spin>
        <Text>dönme</Text>
      </Spin>
      <Wobble>
        <Text>sallanma</Text>
      </Wobble>
      <Pop active={active}>
        <Text>zıplama</Text>
      </Pop>
      <Pulse color="#2E6B3E" />
    </>
  );
}

const texts = ['giriş', 'süzülme', 'dönme', 'sallanma', 'zıplama'];

describe('Motion (tasarım v5 süs animasyonları)', () => {
  const original = AccessibilityInfo.isReduceMotionEnabled;
  afterEach(() => {
    AccessibilityInfo.isReduceMotionEnabled = original;
  });

  it('hareketi azalt açıkken her şeyi son hâliyle gösterir', async () => {
    await renderWithProviders(<Scene />);
    for (const text of texts) expect(screen.getByText(text)).toBeOnTheScreen();
  });

  it('hareket açıkken animasyonlar başlar, içerik yine görünür ve değişince zıplar', async () => {
    jest.useFakeTimers();
    AccessibilityInfo.isReduceMotionEnabled = () => Promise.resolve(false);
    const view = await renderWithProviders(<Scene />);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    await view.rerender(<Scene active />);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    for (const text of texts) expect(screen.getByText(text)).toBeOnTheScreen();
    view.unmount();
    jest.useRealTimers();
  });
});
