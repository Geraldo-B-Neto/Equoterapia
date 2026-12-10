import { env } from '../../config/env';
import { localAuthProvider } from './localAuth';
import { supabaseAuthProvider } from './supabaseAuth';

export const authProvider = env.authProvider === 'supabase' ? supabaseAuthProvider : localAuthProvider;
export * from './types';
