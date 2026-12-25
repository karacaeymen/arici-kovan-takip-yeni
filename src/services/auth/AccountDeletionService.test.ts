import { SyncRequestError } from '../../data/api/sync.client';
import { type ErrorTags, setErrorReporter } from '../../lib/observability/report';

import { createAccountDeletionService } from './AccountDeletionService';

jest.mock('expo-secure-store', () => ({}));

function setup() {
  const events: string[] = [];
  const reported: [unknown, ErrorTags][] = [];
  setErrorReporter((error, tags) => reported.push([error, tags]));
  const api = { deleteAccount: jest.fn(async () => void events.push('api.deleteAccount')) };
  const sync = { stop: jest.fn(() => void events.push('sync.stop')) };
  const localData = {
    wipe: jest.fn((): void | Promise<void> => void events.push('wipe')),
    clearOwner: jest.fn(async () => void events.push('clearOwner')),
  };
  const session = { signOutLocally: jest.fn(async () => void events.push('signOutLocally')) };
  const service = createAccountDeletionService({ api, sync, localData, session });
  return { api, sync, localData, session, service, events, reported };
}

afterEach(() => setErrorReporter(undefined));

describe('AccountDeletionService', () => {
  it('sunucuda siler, sonra senkronu durdurur, yerel veriyi ve oturumu temizler', async () => {
    const t = setup();
    await expect(t.service.deleteAccount()).resolves.toEqual({ localDataCleared: true });
    expect(t.events).toEqual([
      'api.deleteAccount',
      'sync.stop',
      'wipe',
      'clearOwner',
      'signOutLocally',
    ]);
    expect(t.reported).toEqual([]);
  });

  it('sunucu silmezse telefonda hiçbir şey değişmez ve hata bildirilir', async () => {
    const t = setup();
    const failure = new SyncRequestError('network', 'Sunucuya ulaşılamadı');
    t.api.deleteAccount.mockRejectedValueOnce(failure);

    await expect(t.service.deleteAccount()).rejects.toBe(failure);
    expect(t.events).toEqual([]);
    expect(t.reported).toEqual([
      [failure, { layer: 'service', feature: 'auth', operation: 'deleteAccount' }],
    ]);
  });

  it('yerel silme başarısızsa sahiplik kaydı bırakılır, oturum yine kapanır', async () => {
    const t = setup();
    const failure = new Error('disk dolu');
    t.localData.wipe.mockImplementationOnce(() => {
      throw failure;
    });

    await expect(t.service.deleteAccount()).resolves.toEqual({ localDataCleared: false });
    expect(t.localData.clearOwner).not.toHaveBeenCalled();
    expect(t.events).toEqual(['api.deleteAccount', 'sync.stop', 'signOutLocally']);
    expect(t.reported).toEqual([
      [failure, { layer: 'service', feature: 'auth', operation: 'wipeLocalData' }],
    ]);
  });

  it('asenkron yerel silme beklenir', async () => {
    const t = setup();
    t.localData.wipe.mockImplementationOnce(async () => {
      await Promise.resolve();
      t.events.push('wipe:async');
    });
    await t.service.deleteAccount();
    expect(t.events).toEqual([
      'api.deleteAccount',
      'sync.stop',
      'wipe:async',
      'clearOwner',
      'signOutLocally',
    ]);
  });
});
