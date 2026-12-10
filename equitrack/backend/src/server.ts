import { app } from './app';
import { env } from './config/env';

app.listen(env.port, '0.0.0.0', () => {
    console.log(`🚀 Backend EquiTrack em http://localhost:${env.port}  (auth: ${env.authProvider}, storage: ${env.storageProvider})`);
});
