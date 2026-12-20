import { useEffect, useState } from 'react';

export function useGeminiStatus(): { available: boolean; checked: boolean } {
  const [available, setAvailable] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3000);

    fetch('/api/gemini/status', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) return { available: false };
        return res.json() as Promise<{ available?: boolean }>;
      })
      .then((data) => {
        setAvailable(Boolean(data?.available));
      })
      .catch(() => {
        setAvailable(false);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        setChecked(true);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  return { available, checked };
}
