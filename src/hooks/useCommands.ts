import { useEffect, useState } from 'react';

import { getCommands } from '../services/api';
import type { BotCommandCategory } from '../types/api';

export interface UseCommandsResult {
  categories: BotCommandCategory[];
  error: string | null;
  loading: boolean;
}

/**
 * Loads the public command guide and preserves explicit failure state.
 * @returns Command categories, loading state, and any request error.
 */
export const useCommands = (): UseCommandsResult => {
  const [categories, setCategories] = useState<BotCommandCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadCommands = async () => {
      try {
        const result = await getCommands();
        if (active) setCategories(result);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load commands.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadCommands();
    return () => {
      active = false;
    };
  }, []);

  return { categories, error, loading };
};
