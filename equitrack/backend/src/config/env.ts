import 'dotenv/config';

const get = (key: string, fallback?: string): string => {
    const value = process.env[key] ?? fallback;
    if (value === undefined) throw new Error(`Variável de ambiente ausente: ${key}`);
    return value;
};

export const env = {
    port: Number(get('PORT', '3000')),
    corsOrigin: get('CORS_ORIGIN', '*'),
    publicUrl: get('PUBLIC_URL', 'http://localhost:3000'),

    authProvider: get('AUTH_PROVIDER', 'local') as 'local' | 'supabase',
    jwtSecret: get('JWT_SECRET', 'dev-secret'),
    jwtExpiresIn: get('JWT_EXPIRES_IN', '30d'),

    storageProvider: get('STORAGE_PROVIDER', 'local') as 'local' | 'supabase',

    supabaseUrl: process.env.SUPABASE_URL,
    supabaseJwtSecret: process.env.SUPABASE_JWT_SECRET,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    supabaseBucket: process.env.SUPABASE_STORAGE_BUCKET ?? 'fotos',
};
