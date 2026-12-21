import { useCallback, useEffect, useRef, useState } from 'react';

/** Request state and retry control for one dashboard endpoint. */
export interface DashboardSectionState<T> {
  data: T | null;
  error: string | null;
  errorStatus: number | null;
  guildId: string | null;
  loading: boolean;
  reload: () => void;
}

interface StoredDashboardSection<T> {
  data: T | null;
  error: string | null;
  errorStatus: number | null;
  guildId: string | null;
  loading: boolean;
}

/**
 * Loads one dashboard section without coupling it to the other dashboard cards.
 * @param guildId - Currently selected guild, or `undefined` when unavailable.
 * @param load - Section-specific API request.
 * @returns Section data, request state, error state, and a retry callback.
 */
export const useDashboardSection = <T>(
  guildId: string | undefined,
  load: (guildId: string) => Promise<T>
): DashboardSectionState<T> => {
  const requestId = useRef(0);
  const [state, setState] = useState<StoredDashboardSection<T>>({
    data: null,
    error: null,
    errorStatus: null,
    guildId: null,
    loading: Boolean(guildId),
  });
  const reload = useCallback(() => {
    if (guildId === undefined || guildId === '') return;
    const currentRequest = ++requestId.current;
    setState((current) => ({
      data: current.guildId === guildId ? current.data : null,
      error: null,
      errorStatus: null,
      guildId,
      loading: true,
    }));
    void load(guildId).then(
      (data) => {
        if (requestId.current !== currentRequest) return;
        setState({ data, error: null, errorStatus: null, guildId, loading: false });
      },
      (error: unknown) => {
        if (requestId.current !== currentRequest) return;
        setState((current) => ({
          data: current.guildId === guildId ? current.data : null,
          error: error instanceof Error ? error.message : 'Could not load this dashboard section.',
          errorStatus:
            typeof error === 'object' &&
            error !== null &&
            'status' in error &&
            typeof error.status === 'number'
              ? error.status
              : null,
          guildId,
          loading: false,
        }));
      }
    );
  }, [guildId, load]);

  useEffect(() => {
    reload();
    return () => {
      requestId.current += 1;
    };
  }, [reload]);

  const current = guildId !== undefined && state.guildId === guildId;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    errorStatus: current ? state.errorStatus : null,
    guildId: current ? state.guildId : null,
    loading: Boolean(guildId) && (!current || state.loading),
    reload,
  };
};
