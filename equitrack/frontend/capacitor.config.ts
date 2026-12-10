import type { CapacitorConfig } from '@capacitor/cli';

/**
 * APK Android do EquiTrack.
 * O app roda os arquivos do build (dist/) dentro do celular — abre e funciona sem internet.
 * Os dados ficam no IndexedDB do WebView e são sincronizados com a API quando houver conexão.
 */
const config: CapacitorConfig = {
    appId: 'com.equitrack.app',
    appName: 'EquiTrack',
    webDir: 'dist',
    android: {
        // Permite chamar uma API http:// na rede local durante o desenvolvimento.
        // Em produção, use a API em https:// e pode desligar.
        allowMixedContent: true,
    },
};

export default config;
