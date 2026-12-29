import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** False while the server's HTML is being matched, then true. For content that depends on the browser. */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
