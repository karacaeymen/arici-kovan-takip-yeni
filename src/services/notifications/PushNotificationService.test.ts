import type { PushTokensClient } from '../../data/api/push-tokens.client';
import { SyncRequestError } from '../../data/api/sync.client';
import { setErrorReporter } from '../../lib/observability/report';

import {
  createPushNotificationService,
  type PushNotificationServiceDeps,
  type SessionSource,
} from './PushNotificationService';

jest.mock('expo-secure-store', () => ({}));

const TOKEN = 'ExponentPushToken[telefon]';
const flush = () => new Promise((resolve) => setImmediate(resolve));

type Snapshot = ReturnType<SessionSource['getSnapshot']>;
const signedIn = (id: string): Snapshot => ({ status: 'signedIn', user: { id } });
const signedOut: Snapshot = { status: 'signedOut', user: null };

function fakeSession(initial: Snapshot = { status: 'loading', user: null }) {
  let snapshot = initial;
  const listeners = new Set<(s: Snapshot) => void>();
  const source: SessionSource = {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const emit = async (next: Snapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener(next));
    await flush();
  };
  return { source, emit };
}

function setup(overrides: Partial<PushNotificationServiceDeps> = {}, granted = true) {
  let tokenListener: (() => void) | undefined;
  const client = {
    register: jest.fn<Promise<void>, Parameters<PushTokensClient['register']>>(async () => {}),
    unregister: jest.fn<Promise<void>, Parameters<PushTokensClient['unregister']>>(async () => {}),
  };
  const notifications = {
    getPermissionsAsync: jest.fn(async () => ({ granted })),
    getExpoPushTokenAsync: jest.fn(async () => ({ data: TOKEN })),
    addPushTokenListener: jest.fn((listener: () => void) => {
      tokenListener = listener;
      return { remove: jest.fn() };
    }),
  };
  const service = createPushNotificationService({
    client,
    notifications,
    platform: 'android',
    projectId: 'proje-1',
    remotePushAvailable: true,
    ...overrides,
  });
  return { client, notifications, service, rotateToken: () => tokenListener?.() };
}

describe('PushNotificationService', () => {
  const reporter = jest.fn();
  beforeEach(() => {
    reporter.mockReset();
    setErrorReporter(reporter);
  });
  afterAll(() => setErrorReporter(undefined));

  it('oturum açılınca belirteci proje kimliğiyle alır ve kaydeder', async () => {
    const t = setup();
    const session = fakeSession();
    t.service.start(session.source);
    expect(t.client.register).not.toHaveBeenCalled();

    await session.emit(signedIn('a'));

    expect(t.notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proje-1' });
    expect(t.client.register).toHaveBeenCalledWith(TOKEN, 'android');
  });

  it('açılışta oturum zaten açıksa hemen kaydeder; ikinci start bir şey yapmaz', async () => {
    const t = setup();
    const session = fakeSession(signedIn('a'));
    t.service.start(session.source);
    t.service.start(session.source);
    await flush();
    expect(t.client.register).toHaveBeenCalledTimes(1);
    expect(t.notifications.addPushTokenListener).toHaveBeenCalledTimes(1);
  });

  it('aynı hesap ve belirteç bu çalıştırmada bir kez kaydedilir', async () => {
    const t = setup();
    t.service.start(fakeSession(signedIn('a')).source);
    await flush();
    await expect(t.service.register()).resolves.toEqual({ status: 'registered', token: TOKEN });
    expect(t.client.register).toHaveBeenCalledTimes(1);
  });

  it('izin yoksa izin istemez, kaydetmez; izin sonradan verilince register kaydeder', async () => {
    const t = setup({}, false);
    t.service.start(fakeSession(signedIn('a')).source);
    await flush();
    expect(t.client.register).not.toHaveBeenCalled();
    expect(t.notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();

    t.notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
    await expect(t.service.register()).resolves.toEqual({ status: 'registered', token: TOKEN });
  });

  it("push kullanılamıyorsa (Android'de Expo Go) dinleyici eklemez, fırlatmaz, kaydı atlar", async () => {
    const t = setup({ remotePushAvailable: false });
    t.notifications.addPushTokenListener.mockImplementation(() => {
      throw new Error('Expo Go');
    });
    expect(() => t.service.start(fakeSession(signedIn('a')).source)).not.toThrow();
    expect(t.notifications.addPushTokenListener).not.toHaveBeenCalled();
    await expect(t.service.register()).resolves.toEqual({
      status: 'skipped',
      reason: 'unsupported',
    });
    expect(t.notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(t.client.register).not.toHaveBeenCalled();
  });

  it('oturum yokken, desteklenmeyen platformda ya da belirteç alınamazsa atlar', async () => {
    await expect(setup().service.register()).resolves.toEqual({
      status: 'skipped',
      reason: 'signed_out',
    });
    for (const overrides of [{ platform: 'web' }, { projectId: undefined }]) {
      const t = setup(overrides);
      t.service.start(fakeSession(signedIn('a')).source);
      await expect(t.service.register()).resolves.toEqual({
        status: 'skipped',
        reason: 'unsupported',
      });
      expect(t.client.register).not.toHaveBeenCalled();
    }
    const simulator = setup();
    simulator.notifications.getExpoPushTokenAsync.mockRejectedValue(new Error('simülatör'));
    simulator.service.start(fakeSession(signedIn('a')).source);
    await expect(simulator.service.register()).resolves.toMatchObject({ status: 'skipped' });
    expect(reporter).not.toHaveBeenCalled();
  });

  it('bağlantı hatası bildirilmez; sunucu hatası bildirilir; ikisi de fırlatmaz', async () => {
    const t = setup();
    t.client.register.mockRejectedValueOnce(new SyncRequestError('network', 'yok'));
    t.service.start(fakeSession(signedIn('a')).source);
    await flush();
    expect(reporter).not.toHaveBeenCalled();

    t.client.register.mockRejectedValueOnce(new SyncRequestError('server', 'patladı', 500));
    await expect(t.service.register()).resolves.toEqual({ status: 'failed' });
    expect(reporter).toHaveBeenCalledWith(
      expect.any(SyncRequestError),
      expect.objectContaining({ feature: 'notifications', operation: 'register' }),
    );

    await expect(t.service.register()).resolves.toEqual({ status: 'registered', token: TOKEN });
  });

  it('unregister kayıtlı belirteci siler; ikinci çağrı bir şey yapmaz', async () => {
    const t = setup();
    t.service.start(fakeSession(signedIn('a')).source);
    await flush();

    await t.service.unregister();
    await t.service.unregister();

    expect(t.client.unregister).toHaveBeenCalledTimes(1);
    expect(t.client.unregister).toHaveBeenCalledWith(TOKEN);
  });

  it('unregister, sürmekte olan kaydı bekler; hata fırlatmaz', async () => {
    const t = setup();
    let finish: () => void = () => {};
    t.client.register.mockImplementationOnce(() => new Promise<void>((r) => (finish = r)));
    t.client.unregister.mockRejectedValueOnce(new SyncRequestError('network', 'yok'));
    t.service.start(fakeSession(signedIn('a')).source);

    const removal = t.service.unregister();
    await flush();
    expect(t.client.unregister).not.toHaveBeenCalled();
    finish();

    await expect(removal).resolves.toBeUndefined();
    expect(t.client.unregister).toHaveBeenCalledWith(TOKEN);
    expect(reporter).not.toHaveBeenCalled();
  });

  it('oturum kapanınca kayıt unutulur; başka hesapla girişte yeniden kaydedilir', async () => {
    const t = setup();
    const session = fakeSession(signedIn('a'));
    t.service.start(session.source);
    await flush();

    await session.emit(signedOut);
    await t.service.unregister();
    expect(t.client.unregister).not.toHaveBeenCalled();

    await session.emit(signedIn('b'));
    expect(t.client.register).toHaveBeenCalledTimes(2);
  });

  it('telefonun belirteci yenilenince yeniden kaydeder', async () => {
    const t = setup();
    t.service.start(fakeSession(signedIn('a')).source);
    await flush();
    t.notifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[yeni]' });

    t.rotateToken();
    await flush();

    expect(t.client.register).toHaveBeenLastCalledWith('ExponentPushToken[yeni]', 'android');
  });
});
