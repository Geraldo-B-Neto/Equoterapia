import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../../config/env';

/**
 * Armazenamento de arquivos (fotos de praticantes, cavalos e equoterapeutas).
 * local    → ./uploads, servido em /uploads
 * supabase → Supabase Storage (bucket público), via API REST
 */
export interface StorageProvider {
    save(buffer: Buffer, mime: string, folder: string): Promise<string>;
}

const extFromMime = (mime: string) => ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' } as Record<string, string>)[mime] ?? 'jpg';

export const UPLOAD_DIR = path.resolve(__dirname, '..', '..', '..', 'uploads');

const localStorage: StorageProvider = {
    async save(buffer, mime, folder) {
        const name = `${crypto.randomUUID()}.${extFromMime(mime)}`;
        const dir = path.join(UPLOAD_DIR, folder);
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, name), buffer);
        return `${env.publicUrl}/uploads/${folder}/${name}`;
    },
};

const supabaseStorage: StorageProvider = {
    async save(buffer, mime, folder) {
        if (!env.supabaseUrl || !env.supabaseServiceRoleKey) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não configurados');
        const objectPath = `${folder}/${crypto.randomUUID()}.${extFromMime(mime)}`;
        const res = await fetch(`${env.supabaseUrl}/storage/v1/object/${env.supabaseBucket}/${objectPath}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${env.supabaseServiceRoleKey}`, 'Content-Type': mime },
            body: new Uint8Array(buffer),
        });
        if (!res.ok) throw new Error(`Falha no upload para o Supabase Storage: ${res.status} ${await res.text()}`);
        return `${env.supabaseUrl}/storage/v1/object/public/${env.supabaseBucket}/${objectPath}`;
    },
};

export const storage: StorageProvider = env.storageProvider === 'supabase' ? supabaseStorage : localStorage;

/**
 * Aceita "data:image/...;base64,..." (foto tirada offline no celular) e devolve a URL pública.
 * URLs http(s) e valores vazios passam direto.
 */
export async function resolveFoto(value: string | null | undefined, folder: string): Promise<string | null | undefined> {
    if (!value || !value.startsWith('data:')) return value;
    const match = /^data:([\w/+.-]+);base64,(.+)$/.exec(value);
    if (!match) return null;
    return storage.save(Buffer.from(match[2], 'base64'), match[1], folder);
}
