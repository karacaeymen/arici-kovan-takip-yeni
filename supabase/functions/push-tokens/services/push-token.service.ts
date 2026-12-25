import { z } from 'zod';

import {
  createUserPushTokenRepository,
  type PushTokenRepository,
} from '../repositories/push-token.repository.ts';

/** Expo push belirteci; biçim veritabanındaki `push_tokens_token_format` kuralıyla aynıdır. */
export const pushTokenSchema = z
  .string()
  .regex(/^Expo(nent)?PushToken\[[A-Za-z0-9_-]{1,200}\]$/, 'Expo push belirteci değil');

export const pushPlatformSchema = z.enum(['ios', 'android']);
export type PushPlatform = z.infer<typeof pushPlatformSchema>;

export interface PushTokenService {
  /** Belirteci oturumdaki kullanıcıya kaydeder (başka hesaptaysa bu hesaba taşır). */
  register(input: { token: string; platform: PushPlatform }): Promise<void>;
  /**
   * Kullanıcının belirtecini siler. Belirteç yoksa ya da başka hesaba aitse bir şey olmaz; çıkış
   * tekrar denense de sonuç aynıdır.
   */
  unregister(token: string): Promise<void>;
}

export function createPushTokenService(deps: {
  repository: PushTokenRepository;
}): PushTokenService {
  return {
    register: ({ token, platform }) => deps.repository.register(token, platform),
    unregister: async (token) => {
      await deps.repository.remove(token);
    },
  };
}

/** Kullanıcının oturumuyla kurulan servis (route'lar bunu kullanır). */
export function createDefaultPushTokenService(authorization: string): PushTokenService {
  return createPushTokenService({ repository: createUserPushTokenRepository(authorization) });
}
