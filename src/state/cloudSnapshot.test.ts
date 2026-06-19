import { describe, expect, it } from 'vitest';

import { decideInitialSync, isSnapshotSchemaSupported } from './cloudSnapshot';

const emptyState = { activeProgram: null, workoutHistory: [] };
const localState = { activeProgram: { plan: { name: '本机计划' } }, workoutHistory: [] };

describe('decideInitialSync', () => {
  it('keeps an empty account empty', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: null,
      localState: emptyState,
      localDirty: false,
      lastSyncedRevision: null,
      cloudRevision: null,
    })).toBe('empty');
  });

  it('uploads local-only data', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: null,
      localState,
      localDirty: true,
      lastSyncedRevision: null,
      cloudRevision: null,
    })).toBe('upload-local');
  });

  it('restores cloud-only data', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: null,
      localState: emptyState,
      localDirty: false,
      lastSyncedRevision: null,
      cloudRevision: 3,
    })).toBe('use-cloud');
  });

  it('keeps matching clean local data', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: 'user-a',
      localState,
      localDirty: false,
      lastSyncedRevision: 3,
      cloudRevision: 3,
    })).toBe('keep-local');
  });

  it('uploads matching dirty local data', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: 'user-a',
      localState,
      localDirty: true,
      lastSyncedRevision: 3,
      cloudRevision: 3,
    })).toBe('upload-dirty-local');
  });

  it('uses a newer cloud snapshot when local data is clean', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: 'user-a',
      localState,
      localDirty: false,
      lastSyncedRevision: 2,
      cloudRevision: 3,
    })).toBe('use-cloud');
  });

  it('requires a choice when both sides changed', () => {
    expect(decideInitialSync({
      userId: 'user-a',
      ownerUserId: 'user-a',
      localState,
      localDirty: true,
      lastSyncedRevision: 2,
      cloudRevision: 3,
    })).toBe('conflict');
  });

  it('isolates data owned by another account', () => {
    expect(decideInitialSync({
      userId: 'user-b',
      ownerUserId: 'user-a',
      localState,
      localDirty: true,
      lastSyncedRevision: 2,
      cloudRevision: null,
    })).toBe('owner-mismatch');
  });
});

describe('snapshot schema compatibility', () => {
  it('accepts the current schema and rejects unknown versions', () => {
    expect(isSnapshotSchemaSupported(1)).toBe(true);
    expect(isSnapshotSchemaSupported(2)).toBe(false);
  });
});
