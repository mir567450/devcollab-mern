import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';

/**
 * Collaboration notifications:
 *  - every request you received (with Accept / Reject while PENDING)
 *  - the requests you sent that were ACCEPTED or REJECTED
 * The badge counts pending received + completed sent.
 */
export default function useNotifications() {
  const [state, setState] = useState({ status: 'loading', received: [], sent: [] });

  const reload = useCallback(async () => {
    try {
      const received = await api.get('/api/collaboration/received');
      let sent = [];
      try {
        sent = await api.get('/api/collaboration/sent');
      } catch {
        // sent requests are optional
      }
      setState({ status: 'ready', received, sent });
    } catch (error) {
      console.error(error);
      setState((prev) => ({ ...prev, status: 'error' }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const completedSent = useMemo(
    () => state.sent.filter((r) => r.status === 'ACCEPTED' || r.status === 'REJECTED'),
    [state.sent]
  );

  const count = useMemo(
    () => state.received.filter((r) => r.status === 'PENDING').length + completedSent.length,
    [state.received, completedSent]
  );

  return { ...state, completedSent, count, reload };
}
