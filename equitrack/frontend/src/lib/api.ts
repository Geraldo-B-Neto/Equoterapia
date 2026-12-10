import axios from 'axios';
import { API_URL } from './config';

export const TOKEN_KEY = '@EquiTrack:token';

export const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const isNetworkError = (err: unknown) => axios.isAxiosError(err) && !err.response;
export const statusOf = (err: unknown) => (axios.isAxiosError(err) ? err.response?.status : undefined);
export const messageOf = (err: unknown) =>
    (axios.isAxiosError(err) && (err.response?.data as { error?: string })?.error) || (err instanceof Error ? err.message : 'Erro inesperado');
