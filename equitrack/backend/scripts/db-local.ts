/**
 * Sobe um PostgreSQL real e local (sem Docker) para desenvolvimento.
 * Os dados ficam em ./.pgdata. Use `npm run db:local` em um terminal separado.
 * Em produção/Supabase este script não é usado — basta apontar DATABASE_URL para o Supabase.
 */
import EmbeddedPostgres from 'embedded-postgres';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(__dirname, '..', '.pgdata');
const port = 54329;

async function main() {
    const pg = new EmbeddedPostgres({
        databaseDir: dataDir,
        user: 'equitrack',
        password: 'equitrack',
        port,
        persistent: true,
        onLog: () => {},
    });

    const firstRun = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));
    if (firstRun) await pg.initialise();
    await pg.start();
    if (firstRun) await pg.createDatabase('equitrack');

    console.log(`🐘 Postgres local rodando em postgresql://equitrack:equitrack@localhost:${port}/equitrack`);
    console.log('   Ctrl+C para parar.');

    const stop = async () => {
        await pg.stop();
        process.exit(0);
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
