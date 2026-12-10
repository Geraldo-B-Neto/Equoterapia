import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';

type Listener = (online: boolean) => void;
const listeners = new Set<Listener>();
let online = typeof navigator === 'undefined' ? true : navigator.onLine;

const emit = (value: boolean) => {
    if (value === online) return;
    online = value;
    listeners.forEach((l) => l(value));
};

if (Capacitor.isNativePlatform()) {
    Network.getStatus().then((s) => emit(s.connected));
    Network.addListener('networkStatusChange', (s) => emit(s.connected));
} else {
    window.addEventListener('online', () => emit(true));
    window.addEventListener('offline', () => emit(false));
}

export const isOnline = () => online;
export const onNetworkChange = (l: Listener) => {
    listeners.add(l);
    return () => {
        listeners.delete(l);
    };
};
