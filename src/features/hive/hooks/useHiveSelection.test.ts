import { act, renderHook } from '@testing-library/react-native';

import type { HiveService } from '../services/HiveService';

import { useHiveSelection } from './useHiveSelection';

const mockService = { setStatus: jest.fn() } as unknown as jest.Mocked<HiveService>;
jest.mock('../services', () => ({ getHiveService: () => mockService }));

const render = (ids: string[] = ['a', 'b', 'c']) =>
  renderHook(({ visible }: { visible: string[] }) => useHiveSelection(visible), {
    initialProps: { visible: ids },
  });

beforeEach(() => jest.clearAllMocks());

describe('useHiveSelection', () => {
  it('basılı tutulan kovanla seçim açılır; dokunulan kovan seçilir ya da bırakılır', async () => {
    const { result } = await render();
    expect(result.current.selecting).toBe(false);

    await act(async () => result.current.start('b'));
    expect(result.current.selecting).toBe(true);
    expect(result.current.selectedIds).toEqual(['b']);

    await act(async () => result.current.toggle('a'));
    await act(async () => result.current.toggle('b'));
    expect(result.current.selectedIds).toEqual(['a']);
    expect(result.current.isSelected('a')).toBe(true);
  });

  it('tümünü seçer; filtreyle gizlenen kovan seçili sayılmaz', async () => {
    const { result, rerender } = await render();
    await act(async () => result.current.start());
    await act(async () => result.current.selectAll());
    expect(result.current.selectedIds).toEqual(['a', 'b', 'c']);

    await rerender({ visible: ['a', 'c'] });
    expect(result.current.selectedIds).toEqual(['a', 'c']);
  });

  it('durumu seçilenlere uygular ve seçimi kapatır', async () => {
    const { result } = await render();
    await act(async () => result.current.start('a'));
    await act(async () => result.current.toggle('c'));
    await act(async () => result.current.openStatusSheet());
    expect(result.current.sheetVisible).toBe(true);

    await act(async () => result.current.applyStatus('sold'));
    expect(mockService.setStatus).toHaveBeenCalledWith(['a', 'c'], 'sold');
    expect(result.current.selecting).toBe(false);
    expect(result.current.sheetVisible).toBe(false);
    expect(result.current.selectedIds).toEqual([]);
  });

  it('uygulanamazsa seçim kalır ve hata gösterilir', async () => {
    mockService.setStatus.mockImplementationOnce(() => {
      throw new Error('disk');
    });
    const { result } = await render();
    await act(async () => result.current.start('a'));
    await act(async () => result.current.applyStatus('dead'));

    expect(result.current.failed).toBe(true);
    expect(result.current.selecting).toBe(true);
    expect(result.current.selectedIds).toEqual(['a']);
  });

  it('vazgeçince seçim temizlenir', async () => {
    const { result } = await render();
    await act(async () => result.current.start('a'));
    await act(async () => result.current.cancel());
    expect(result.current.selecting).toBe(false);
    expect(result.current.selectedIds).toEqual([]);
  });
});
