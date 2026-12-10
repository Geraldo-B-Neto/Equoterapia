import { useEffect, useState } from 'react';
import { getSyncState, subscribeSync, SyncState } from '../lib/sync';

export const useSyncState = (): SyncState => {
    const [s, setS] = useState(getSyncState());
    useEffect(() => subscribeSync(setS), []);
    return s;
};
