import type { BottomTabBarProps } from 'expo-router/tabs';
import { Text } from 'react-native';

import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { GlassTabBar } from './GlassTabBar';

function makeProps(defaultPrevented = false) {
  const routes = [
    { key: 'index-1', name: 'index', params: undefined },
    { key: 'apiaries-1', name: 'apiaries', params: undefined },
  ];
  const descriptors = {
    'index-1': { options: { title: 'Ana Sayfa', tabBarIcon: () => <Text>ev</Text> } },
    'apiaries-1': { options: { title: 'Arılıklar' } },
  };
  const emitter = { emit: jest.fn(() => ({ defaultPrevented })) };
  const navigateToTab = jest.fn();
  const props = {
    state: { index: 0, routes },
    descriptors,
    emitter,
    navigateToTab,
    insets: { top: 0, bottom: 20, left: 0, right: 0 },
  } as unknown as BottomTabBarProps;
  return { props, emitter, navigateToTab };
}

describe('GlassTabBar', () => {
  it('sekmeleri adlarıyla gösterir; etkin sekme seçilidir', async () => {
    const { props } = makeProps();
    await renderWithProviders(<GlassTabBar {...props} />);

    expect(screen.getByRole('tab', { name: 'Ana Sayfa' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Arılıklar' })).not.toBeSelected();
    expect(screen.getByText('ev')).toBeOnTheScreen();
    expect(screen.getByText('Ana Sayfa')).toHaveProp('numberOfLines', 1);
  });

  it('başka bir sekmeye basınca oraya geçer', async () => {
    const { props, emitter, navigateToTab } = makeProps();
    await renderWithProviders(<GlassTabBar {...props} />);

    await fireEvent.press(screen.getByRole('tab', { name: 'Arılıklar' }));

    expect(emitter.emit).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'tabPress', target: 'apiaries-1' }),
    );
    expect(navigateToTab).toHaveBeenCalledWith('apiaries-1');
  });

  it('etkin sekmeye basınca ya da olay engellenince geçmez', async () => {
    const { props, navigateToTab } = makeProps(true);
    await renderWithProviders(<GlassTabBar {...props} />);

    await fireEvent.press(screen.getByRole('tab', { name: 'Ana Sayfa' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Arılıklar' }));

    expect(navigateToTab).not.toHaveBeenCalled();
  });
});
