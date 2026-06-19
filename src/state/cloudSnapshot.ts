export const SNAPSHOT_SCHEMA_VERSION = 1;

export type CloudSnapshotState<TProgram, THistory> = {
  activeProgram: TProgram | null;
  workoutHistory: THistory[];
};

export type CloudSnapshotRow<TState> = {
  user_id: string;
  state: TState;
  schema_version: number;
  revision: number;
  updated_at: string;
};

export type SyncSummary = {
  planName: string;
  historyCount: number;
  updatedAt: string;
  revision: number;
};

export type InitialSyncDecision =
  | 'empty'
  | 'upload-local'
  | 'use-cloud'
  | 'keep-local'
  | 'upload-dirty-local'
  | 'conflict'
  | 'owner-mismatch';

export function hasSnapshotData(state: CloudSnapshotState<unknown, unknown>) {
  return Boolean(state.activeProgram) || state.workoutHistory.length > 0;
}

export function isSnapshotSchemaSupported(version: number) {
  return version === SNAPSHOT_SCHEMA_VERSION;
}

export function summarizeSnapshot(
  state: CloudSnapshotState<{ plan?: { name?: string } } | null, unknown>,
  updatedAt: string,
  revision: number,
): SyncSummary {
  return {
    planName: state.activeProgram?.plan?.name?.trim() || '暂无计划',
    historyCount: state.workoutHistory.length,
    updatedAt,
    revision,
  };
}

export function decideInitialSync({
  userId,
  ownerUserId,
  localState,
  localDirty,
  lastSyncedRevision,
  cloudRevision,
}: {
  userId: string;
  ownerUserId: string | null;
  localState: CloudSnapshotState<unknown, unknown>;
  localDirty: boolean;
  lastSyncedRevision: number | null;
  cloudRevision: number | null;
}): InitialSyncDecision {
  const localHasData = hasSnapshotData(localState);

  if (ownerUserId && ownerUserId !== userId) {
    return 'owner-mismatch';
  }

  if (cloudRevision === null) {
    return localHasData ? 'upload-local' : 'empty';
  }

  if (!localHasData) {
    return 'use-cloud';
  }

  if (!ownerUserId || lastSyncedRevision === null) {
    return 'conflict';
  }

  if (lastSyncedRevision > cloudRevision) {
    return 'conflict';
  }

  if (lastSyncedRevision < cloudRevision) {
    return localDirty ? 'conflict' : 'use-cloud';
  }

  return localDirty ? 'upload-dirty-local' : 'keep-local';
}
