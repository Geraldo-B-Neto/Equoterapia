/**
 * Configuração do servidor remoto (.env do frontend).
 *
 * Supabase (recomendado): defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY.
 *   O app fala direto com o Supabase — funciona no celular de qualquer lugar.
 *
 * API Express (backend/): deixe o Supabase vazio e defina VITE_API_URL.
 *   No APK, "localhost" é o próprio celular — use o IP da máquina na rede (ex.: http://192.168.0.10:3000/api).
 */
export const SUPABASE_URL: string | undefined = import.meta.env.VITE_SUPABASE_URL || undefined;
export const SUPABASE_KEY: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || undefined;
export const USE_SUPABASE = !!(SUPABASE_URL && SUPABASE_KEY);

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
