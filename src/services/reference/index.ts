import { randomUUID } from 'expo-crypto';

import { getContentFeedbackClient } from '../../data/api/content-feedback.client';
import { getReferenceContentClient } from '../../data/api/reference-content.client';
import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';

import {
  type ContentFeedbackService,
  createContentFeedbackService,
} from './ContentFeedbackService';
import {
  createReferenceContentService,
  type ReferenceContentService,
} from './ReferenceContentService';

// Referans içerik servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T4.1). Sürüm kontrolü
// her başarılı senkrondan sonra yapılır (`src/services/sync/index.ts` → `afterSync`).

let service: ReferenceContentService | undefined;

export function getReferenceContentService(): ReferenceContentService {
  service ??= createReferenceContentService({
    client: getReferenceContentClient(),
    cache: getRepositories(systemClock).referenceCache,
    clock: systemClock,
  });
  return service;
}

let feedbackService: ContentFeedbackService | undefined;

/**
 * İçerik geri bildirimi servisi (T4.3). Kuyrukta bekleyenler her başarılı senkrondan sonra
 * gönderilir (`src/services/sync/index.ts` → `afterSync`).
 */
export function getContentFeedbackService(): ContentFeedbackService {
  feedbackService ??= createContentFeedbackService({
    client: getContentFeedbackClient(),
    queue: getRepositories(systemClock).contentFeedbackQueue,
    clock: systemClock,
    createId: randomUUID,
  });
  return feedbackService;
}

export type { CachedReferenceItem } from '../../data/repositories';
export type { ReferenceContentService, ReferenceRefreshResult } from './ReferenceContentService';
export type {
  ContentFeedbackService,
  FlushFeedbackResult,
  SubmitFeedbackResult,
} from './ContentFeedbackService';
export type {
  ContentFeedbackInput,
  FeedbackContent,
  FeedbackReason,
} from '../../domain/reference/content-feedback';
