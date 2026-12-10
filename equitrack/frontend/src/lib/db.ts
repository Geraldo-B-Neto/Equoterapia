import Dexie, { Table } from 'dexie';
import { EntityMap, EntityName, ICavalo, IEquoterapeuta, IFormulario, IPraticante, ISessao } from '../types';

/** Registro alterado no aparelho e ainda não confirmado pelo servidor. */
export interface DirtyEntry {
    key: string; // `${entity}:${id}`
    entity: EntityName;
    id: string;
    modifiedAt: string;
    error?: string;
    attempts: number;
}

export interface MetaEntry {
    key: string;
    value: unknown;
}

/**
 * Banco local (IndexedDB). No navegador e no APK é a fonte de verdade das telas:
 * tudo é lido daqui e o sync mantém o servidor em dia.
 */
class EquiTrackDB extends Dexie {
    equoterapeutas!: Table<IEquoterapeuta, string>;
    praticantes!: Table<IPraticante, string>;
    cavalos!: Table<ICavalo, string>;
    formularios!: Table<IFormulario, string>;
    sessoes!: Table<ISessao, string>;
    dirty!: Table<DirtyEntry, string>;
    meta!: Table<MetaEntry, string>;

    constructor() {
        // 'strict': o Chrome/WebView só confirma a gravação depois de escrever no disco.
        // Sem isso, fechar o app logo após salvar podia perder o dado.
        super('equitrack', { chromeTransactionDurability: 'strict' });
        this.version(1).stores({
            equoterapeutas: 'id, nome, updatedAt',
            praticantes: 'id, nome, updatedAt',
            cavalos: 'id, nome, status, updatedAt',
            formularios: 'id, titulo, categoria, updatedAt',
            sessoes: 'id, praticanteId, cavaloId, equoterapeutaId, formularioId, status, inicio, updatedAt',
            dirty: 'key, entity',
            meta: 'key',
        });
    }

    entity<K extends EntityName>(name: K): Table<EntityMap[K], string> {
        return (this as unknown as Record<EntityName, Table<EntityMap[K], string>>)[name];
    }
}

export const db = new EquiTrackDB();

// Pede ao navegador para não apagar os dados locais quando faltar espaço.
void navigator.storage?.persist?.().catch(() => {});

export const getMeta = async <T>(key: string): Promise<T | undefined> => (await db.meta.get(key))?.value as T | undefined;
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value });
