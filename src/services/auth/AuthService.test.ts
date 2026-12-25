import { AuthRequestError, type AuthUser } from '../../data/api/auth.client';
import { setErrorReporter } from '../../lib/observability/report';

import { createAuthService } from './AuthService';

jest.mock('expo-secure-store', () => ({}));

const EMAIL = 'ali@ornek.com';
const USER: AuthUser = { id: 'kullanici-1', email: EMAIL };
const OTHER: AuthUser = { id: 'kullanici-2', email: 'veli@ornek.com' };

/** Bekleyen promise'lerin (güvenli depo okuması vb.) tamamlanmasını bekler. */
const flush = () => new Promise((resolve) => setImmediate(resolve));

function setup(
  currentState: string | null = 'active',
  owner: string | null = USER.id,
  beforeSignOut?: () => Promise<void>,
) {
  let userListener: ((user: AuthUser | null) => void) | undefined;
  let appListener: ((state: string) => void) | undefined;
  const client = {
    sendCode: jest.fn(async () => {}),
    verifyCode: jest.fn(async () => USER),
    signOut: jest.fn(async () => {}),
    onUserChange: jest.fn((listener: (user: AuthUser | null) => void) => {
      userListener = listener;
      return () => {};
    }),
    setAutoRefresh: jest.fn(),
  };
  const sync = { start: jest.fn(), stop: jest.fn() };
  const appState = {
    currentState,
    addEventListener: jest.fn((_type: 'change', listener: (state: string) => void) => {
      appListener = listener;
      return { remove: jest.fn() };
    }),
  };
  const events: string[] = [];
  let storedOwner = owner;
  const localData = {
    getOwner: jest.fn(async () => storedOwner),
    setOwner: jest.fn(async (userId: string) => {
      events.push(`setOwner:${userId}`);
      storedOwner = userId;
    }),
    wipe: jest.fn(() => {
      events.push('wipe');
    }),
  };
  sync.start.mockImplementation(() => events.push('sync.start'));
  const service = createAuthService({ client, sync, appState, localData, beforeSignOut });
  return {
    client,
    sync,
    localData,
    events,
    service,
    emitUser: async (user: AuthUser | null) => {
      userListener?.(user);
      await flush();
    },
    setAppState: (state: string) => appListener?.(state),
  };
}

describe('AuthService', () => {
  const reporter = jest.fn();
  beforeEach(() => {
    reporter.mockReset();
    setErrorReporter(reporter);
  });
  afterAll(() => setErrorReporter(undefined));

  describe('oturum durumu', () => {
    it('depodaki oturum okunana kadar loading; sonra signedIn/signedOut', async () => {
      const t = setup();
      expect(t.service.getSnapshot()).toEqual({ status: 'loading', user: null });

      t.service.start();
      await t.emitUser(USER);
      expect(t.service.getSnapshot()).toEqual({ status: 'signedIn', user: USER });

      await t.emitUser(null);
      expect(t.service.getSnapshot()).toEqual({ status: 'signedOut', user: null });
    });

    it('oturum açılınca senkronu başlatır, kapanınca durdurur', async () => {
      const t = setup();
      t.service.start();

      await t.emitUser(USER);
      await t.emitUser(USER); // belirteç yenilendi: aynı kullanıcı, tekrar başlatılmaz
      await t.emitUser(null);

      expect(t.sync.start).toHaveBeenCalledTimes(1);
      expect(t.sync.stop).toHaveBeenCalledTimes(1);
    });

    it('abonelere değişikliği bildirir; abonelik kaldırılabilir', async () => {
      const t = setup();
      const listener = jest.fn();
      const unsubscribe = t.service.subscribe(listener);
      t.service.start();

      await t.emitUser(USER);
      unsubscribe();
      await t.emitUser(null);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith({ status: 'signedIn', user: USER });
    });

    it('start bir kez dinlemeye başlar; belirteç yenileme uygulama öndeyken açıktır', () => {
      const t = setup('background');
      t.service.start();
      t.service.start();

      expect(t.client.onUserChange).toHaveBeenCalledTimes(1);
      expect(t.client.setAutoRefresh).toHaveBeenLastCalledWith(false);
      t.setAppState('active');
      expect(t.client.setAutoRefresh).toHaveBeenLastCalledWith(true);
      t.setAppState('background');
      expect(t.client.setAutoRefresh).toHaveBeenLastCalledWith(false);
    });

    it('uygulama durumu bilinmiyorsa öndeymiş gibi davranır', () => {
      const t = setup(null);
      t.service.start();
      expect(t.client.setAutoRefresh).toHaveBeenCalledWith(true);
    });
  });

  describe('requestCode', () => {
    it('adresi boşluksuz ve küçük harfle kullanıp kod gönderir', async () => {
      const t = setup();
      await expect(t.service.requestCode('  Ali@Ornek.com ')).resolves.toBe(EMAIL);
      expect(t.client.sendCode).toHaveBeenCalledWith(EMAIL);
    });

    it('geçersiz adreste sunucuya gitmez, bildirmez', async () => {
      const t = setup();
      await expect(t.service.requestCode('ali@ornek')).rejects.toMatchObject({
        kind: 'invalid_email',
      });
      expect(t.client.sendCode).not.toHaveBeenCalled();
      expect(reporter).not.toHaveBeenCalled();
    });

    it('kullanıcı kaynaklı hatayı bildirmez, sunucu ayar hatasını bildirir', async () => {
      const t = setup();
      t.client.sendCode
        .mockRejectedValueOnce(new AuthRequestError('rate_limited', 'çok sık'))
        .mockRejectedValueOnce(new AuthRequestError('unavailable', 'e-posta kapalı'));

      await expect(t.service.requestCode(EMAIL)).rejects.toMatchObject({
        kind: 'rate_limited',
      });
      expect(reporter).not.toHaveBeenCalled();
      await expect(t.service.requestCode(EMAIL)).rejects.toMatchObject({
        kind: 'unavailable',
      });
      expect(reporter).toHaveBeenCalledWith(expect.any(AuthRequestError), {
        layer: 'service',
        feature: 'auth',
        operation: 'requestCode',
      });
    });

    it('beklenmeyen hatayı unknown olarak fırlatır ve bildirir', async () => {
      const t = setup();
      const error = new Error('bozuk');
      t.client.sendCode.mockRejectedValueOnce(error);

      await expect(t.service.requestCode(EMAIL)).rejects.toMatchObject({ kind: 'unknown' });
      expect(reporter).toHaveBeenCalledWith(error, expect.objectContaining({ feature: 'auth' }));
    });
  });

  describe('verifyCode', () => {
    it('kodu doğrular, oturumu açar ve senkronu başlatır', async () => {
      const t = setup();
      await expect(t.service.verifyCode(EMAIL, '123 456')).resolves.toEqual(USER);

      expect(t.client.verifyCode).toHaveBeenCalledWith(EMAIL, '123456');
      expect(t.service.getSnapshot().status).toBe('signedIn');
      expect(t.sync.start).toHaveBeenCalledTimes(1);
    });

    it('6 haneli olmayan kodu sunucuya göndermez', async () => {
      const t = setup();
      await expect(t.service.verifyCode(EMAIL, '123')).rejects.toMatchObject({
        kind: 'invalid_code',
      });
      expect(t.client.verifyCode).not.toHaveBeenCalled();
    });

    it('yanlış kodda oturum açılmaz', async () => {
      const t = setup();
      t.client.verifyCode.mockRejectedValueOnce(new AuthRequestError('invalid_code', 'yanlış'));

      await expect(t.service.verifyCode(EMAIL, '000000')).rejects.toMatchObject({
        kind: 'invalid_code',
      });
      expect(t.service.getSnapshot().status).toBe('loading');
      expect(t.sync.start).not.toHaveBeenCalled();
    });
  });

  describe('hesap değişiminde yerel veri', () => {
    it('aynı hesap yeniden girince yerel veri silinmez', async () => {
      const t = setup('active', USER.id);
      await t.service.verifyCode(EMAIL, '123456');
      await t.service.signOut();
      await t.service.verifyCode(EMAIL, '123456');

      expect(t.localData.wipe).not.toHaveBeenCalled();
      expect(t.localData.setOwner).not.toHaveBeenCalled();
      expect(t.service.getSnapshot().status).toBe('signedIn');
    });

    it('sahibi bilinmeyen veride (ilk giriş, eski sürüm) silmeden sahibi kaydeder', async () => {
      const t = setup('active', null);
      await t.service.verifyCode(EMAIL, '123456');

      expect(t.localData.wipe).not.toHaveBeenCalled();
      expect(t.events).toEqual([`setOwner:${USER.id}`, 'sync.start']);
    });

    it('başka hesap girince önce siler, sonra sahibi kaydeder, sonra oturumu açar', async () => {
      const t = setup('active', OTHER.id);
      const statuses: string[] = [];
      t.service.subscribe((snapshot) => statuses.push(`${snapshot.status}:${t.events.join(',')}`));

      await t.service.verifyCode(EMAIL, '123456');

      expect(t.events).toEqual(['wipe', `setOwner:${USER.id}`, 'sync.start']);
      // Oturum açık sayıldığında silme ve kayıt bitmiştir (ekranlar eski veriyi görmez).
      expect(statuses).toEqual([`signedIn:wipe,setOwner:${USER.id}`]);
    });

    it('depodaki oturum başka hesaba aitse açılışta da siler', async () => {
      const t = setup('active', OTHER.id);
      t.service.start();
      await t.emitUser(USER);

      expect(t.localData.wipe).toHaveBeenCalledTimes(1);
      expect(t.service.getSnapshot()).toEqual({ status: 'signedIn', user: USER });
    });

    it('giriş ve oturum olayı aynı anda gelse de bir kez siler', async () => {
      const t = setup('active', OTHER.id);
      t.service.start();
      t.client.verifyCode.mockImplementationOnce(async () => {
        await t.emitUser(USER);
        return USER;
      });

      await t.service.verifyCode(EMAIL, '123456');
      await t.emitUser(USER);

      expect(t.localData.wipe).toHaveBeenCalledTimes(1);
      expect(t.localData.setOwner).toHaveBeenCalledTimes(1);
      expect(t.sync.start).toHaveBeenCalledTimes(1);
    });

    it('silme başarısız olursa oturum açılmaz, oturum kapatılır ve hata bildirilir', async () => {
      const t = setup('active', OTHER.id);
      const error = new Error('disk dolu');
      t.localData.wipe.mockImplementationOnce(() => {
        throw error;
      });

      await expect(t.service.verifyCode(EMAIL, '123456')).rejects.toMatchObject({
        kind: 'unknown',
      });

      expect(t.service.getSnapshot()).toEqual({ status: 'signedOut', user: null });
      expect(t.client.signOut).toHaveBeenCalled();
      expect(t.localData.setOwner).not.toHaveBeenCalled();
      expect(t.sync.start).not.toHaveBeenCalled();
      expect(reporter).toHaveBeenCalledWith(
        error,
        expect.objectContaining({ operation: 'verifyCode' }),
      );

      // Bir sonraki girişte silme yeniden denenir.
      await t.service.verifyCode(EMAIL, '123456');
      expect(t.localData.wipe).toHaveBeenCalledTimes(2);
      expect(t.service.getSnapshot().status).toBe('signedIn');
    });

    it("açılıştaki silme hatası Sentry'ye gider ve oturum kapanır", async () => {
      const t = setup('active', OTHER.id);
      t.localData.wipe.mockImplementationOnce(() => {
        throw new Error('disk dolu');
      });
      t.service.start();
      await t.emitUser(USER);

      expect(t.service.getSnapshot().status).toBe('signedOut');
      expect(t.client.signOut).toHaveBeenCalled();
      expect(reporter).toHaveBeenCalledWith(expect.any(Error), {
        layer: 'service',
        feature: 'auth',
        operation: 'claimLocalData',
      });
    });

    it('hazırlık sürerken oturum kapanırsa eski giriş uygulanmaz', async () => {
      const t = setup('active', OTHER.id);
      let release: () => void = () => {};
      t.localData.getOwner.mockImplementationOnce(
        () => new Promise<string | null>((resolve) => (release = () => resolve(OTHER.id))),
      );
      t.service.start();
      await t.emitUser(USER);
      await t.emitUser(null);

      release();
      await flush();

      expect(t.service.getSnapshot()).toEqual({ status: 'signedOut', user: null });
      expect(t.sync.start).not.toHaveBeenCalled();
    });
  });

  it('signOut oturumu kapatır ve senkronu durdurur', async () => {
    const t = setup();
    await t.service.verifyCode(EMAIL, '123456');

    await t.service.signOut();

    expect(t.client.signOut).toHaveBeenCalled();
    expect(t.service.getSnapshot()).toEqual({ status: 'signedOut', user: null });
    expect(t.sync.stop).toHaveBeenCalledTimes(1);
  });

  it('beforeSignOut, oturum kapanmadan önce çalışır (push belirteci silinir)', async () => {
    const order: string[] = [];
    const t = setup('active', USER.id, async () => {
      order.push('beforeSignOut');
    });
    t.client.signOut.mockImplementation(async () => {
      order.push('client.signOut');
    });
    await t.service.verifyCode(EMAIL, '123456');

    await t.service.signOut();

    expect(order).toEqual(['beforeSignOut', 'client.signOut']);
    expect(t.service.getSnapshot().status).toBe('signedOut');
  });

  it('beforeSignOut başarısız olsa da çıkış yapılır', async () => {
    const t = setup('active', USER.id, async () => {
      throw new Error('bağlantı yok');
    });
    await t.service.verifyCode(EMAIL, '123456');

    await expect(t.service.signOut()).resolves.toBeUndefined();

    expect(t.client.signOut).toHaveBeenCalled();
    expect(t.service.getSnapshot().status).toBe('signedOut');
  });
});
