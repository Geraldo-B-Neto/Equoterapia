import React, { createContext, useCallback, useEffect, useState, ReactNode } from 'react';
import { remote } from '../lib/remote';
import { clearLocalData, startSyncLoop, syncNow } from '../lib/sync';
import { db } from '../lib/db';
import { iniciarLembretes, pararLembretes } from '../lib/lembretes';
import { definirEscopo } from '../lib/escopo';
import { IUser } from '../types';

const USER_KEY = '@EquiTrack:user';

interface AuthContextData {
    user: IUser | null;
    isAdmin: boolean;
    login: (email: string, senha: string) => Promise<void>;
    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextData>({} as AuthContextData);

/**
 * Autenticação. O primeiro login precisa de internet; depois disso o token e o usuário
 * ficam salvos no aparelho e o app abre normalmente offline.
 * O login em si é feito por lib/remote.ts (Supabase Auth ou API Express).
 */
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<IUser | null>(() => {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? (JSON.parse(raw) as IUser) : null;
    });
    // Escopo de sessões atualizado já na renderização (antes das telas lerem o banco local).
    definirEscopo(user);

    useEffect(() => {
        if (!user) return;
        startSyncLoop();
        iniciarLembretes();
        // Atualiza dados do usuário (nome/foto) quando houver internet
        remote
            .me()
            .then((data) => {
                localStorage.setItem(USER_KEY, JSON.stringify(data));
                setUser(data);
            })
            .catch(() => {}); // offline ou sessão expirada: o indicador de sync avisa
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const login = useCallback(async (email: string, senha: string) => {
        const data = { user: await remote.login(email, senha) };
        const previous = localStorage.getItem(USER_KEY);
        // Outro usuário no mesmo aparelho: não mistura dados locais
        if (previous && (JSON.parse(previous) as IUser).id !== data.user.id && (await db.dirty.count()) === 0) await clearLocalData();
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        setUser(data.user);
        // A primeira sincronização roda em segundo plano: o app abre na hora e as listas vão aparecendo.
        void syncNow();
    }, []);

    const logout = useCallback(async () => {
        await pararLembretes();
        await remote.logout();
        localStorage.removeItem(USER_KEY);
        await clearLocalData();
        setUser(null);
    }, []);

    return <AuthContext.Provider value={{ user, isAdmin: user?.role === 'ADMIN', login, logout }}>{children}</AuthContext.Provider>;
};
