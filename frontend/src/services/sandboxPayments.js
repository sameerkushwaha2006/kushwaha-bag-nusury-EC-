import { useEffect, useState } from 'react';
import { customerAPI } from './api';

export function useSandboxPayments(check = true) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!check) return;
    const controller = new AbortController();
    customerAPI.get('/customer/payments/config', { signal: controller.signal })
      .then(({ data }) => setEnabled(data.enabled))
      .catch(() => {});
    return () => controller.abort();
  }, [check]);
  return enabled;
}
