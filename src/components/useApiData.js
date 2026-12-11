import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/index.js';

export function useApiData(method, args = []) {
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [result, setResult] = useState({ status: 'loading', value: null, error: null });
  const argsKey = JSON.stringify(args);

  useEffect(() => {
    let active = true;
    setResult({ status: 'loading', value: null, error: null });
    api[method](...JSON.parse(argsKey)).then((value) => {
      if (active) setResult({ status: 'data', value, error: null });
    }).catch((error) => {
      if (active) setResult({ status: 'error', value: null, error: error instanceof Error ? error.message : 'The request could not be completed.' });
    });
    return () => { active = false; };
  }, [method, argsKey, refreshVersion]);

  const retry = useCallback(() => setRefreshVersion((version) => version + 1), []);
  return { ...result, retry };
}