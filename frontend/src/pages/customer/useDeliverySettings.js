import { useEffect, useState } from 'react';
import { customerAPI } from '../../services/api';

export function useDeliverySettings() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    customerAPI.get('/delivery', { signal: controller.signal }).then(({ data }) => setSettings(data.settings))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);
  return { settings, error, retry: () => retry(value => value + 1) };
}

export function deliveryFee(settings, subtotal, fulfillment = 'delivery') {
  if (!settings) return null;
  return fulfillment === 'pickup' || (settings.freeDeliveryAt !== null && subtotal >= settings.freeDeliveryAt)
    ? 0 : settings.deliveryFee;
}
