import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const MINUTE = 60_000;

function readClock() {
  return { now: Date.now(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' };
}

export type DeadlineClock = ReturnType<typeof readClock>;

/** One clock for the detailed board, not one timer per card. */
export function useDeadlineClock(enabled: boolean): DeadlineClock {
  const [clock, setClock] = useState(readClock);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      const current = readClock();
      setClock(current);
      // Enter the new minute strictly after :00. Timed deadlines store whole minutes.
      const elapsed = current.now % MINUTE;
      timer = setTimeout(refresh, elapsed === 0 ? 1 : MINUTE - elapsed + 1);
    };
    const onState = (state: string) => {
      clearTimeout(timer);
      if (state === 'active' || state === 'unknown') refresh();
    };
    const listener = AppState.addEventListener('change', onState);
    onState(AppState.currentState ?? 'unknown');
    return () => { listener.remove(); clearTimeout(timer); };
  }, [enabled]);
  return clock;
}
