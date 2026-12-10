import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { liveQuery, Subscription } from 'dexie';
import { db } from './db';
import { ISessao } from '../types';
import { sessaoVisivel } from './escopo';

/**
 * Lembretes de sessões pendentes: a cada 30 minutos enquanto houver sessão
 * PENDENTE ou EM_ANDAMENTO no aparelho.
 *
 * APK: notificações locais agendadas no Android (chegam mesmo com o app fechado).
 *      São agendados os próximos 16 lembretes (8 horas), alinhados ao início da sessão
 *      mais antiga, e refeitos sempre que as sessões pendentes mudam ou o app abre.
 * Navegador: notificação do navegador enquanto o app estiver aberto (se o usuário permitir).
 */
const INTERVALO_MS = 30 * 60_000;
const QTD = 16;
const BASE_ID = 7000;
const nativo = Capacitor.isNativePlatform();

const aberta = (s: ISessao) => !s.deletedAt && sessaoVisivel(s) && (s.status === 'PENDENTE' || s.status === 'EM_ANDAMENTO');
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

async function textoLembrete(abertas: ISessao[]) {
    if (abertas.length === 1) {
        const s = abertas[0];
        const p = await db.praticantes.get(s.praticanteId);
        return { title: 'Sessão pendente', body: `${p?.nome ?? 'Praticante'} — iniciada às ${hora(s.inicio)}. Toque para finalizar.` };
    }
    return { title: `${abertas.length} sessões pendentes`, body: 'Há sessões aguardando finalização. Toque para ver.' };
}

/** Próximos horários: início da sessão mais antiga + múltiplos de 30 min, a partir de agora. */
function proximosHorarios(abertas: ISessao[]): Date[] {
    const base = Math.min(...abertas.map((s) => new Date(s.inicio).getTime()));
    const agora = Date.now() + 60_000;
    let t = base + Math.max(1, Math.ceil((agora - base) / INTERVALO_MS)) * INTERVALO_MS;
    const out: Date[] = [];
    for (let i = 0; i < QTD; i++, t += INTERVALO_MS) out.push(new Date(t));
    return out;
}

async function cancelarNativos() {
    const ids = Array.from({ length: QTD }, (_, i) => ({ id: BASE_ID + i }));
    await LocalNotifications.cancel({ notifications: ids }).catch(() => {});
}

async function agendarNativos(abertas: ISessao[]) {
    await cancelarNativos();
    if (!abertas.length) return;
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted' && (await LocalNotifications.requestPermissions()).display !== 'granted') return;
    const { title, body } = await textoLembrete(abertas);
    const destino = abertas.length === 1 ? `/sessoes/${abertas[0].id}/aplicar` : '/notificacoes';
    await LocalNotifications.schedule({
        notifications: proximosHorarios(abertas).map((at, i) => ({
            id: BASE_ID + i,
            title,
            body,
            // inexato: não abre a tela de "Alarmes e lembretes" do Android; pode atrasar poucos minutos
            schedule: { at, allowWhileIdle: true },
            isExactNotification: false,
            extra: { destino },
        })),
    });
}

// ---- navegador ----
let webTimer: ReturnType<typeof setInterval> | undefined;
let webUltimo = 0;
function agendarWeb(abertas: ISessao[]) {
    clearInterval(webTimer);
    if (!abertas.length || typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') void Notification.requestPermission();
    webTimer = setInterval(async () => {
        if (Notification.permission !== 'granted') return;
        const prox = proximosHorarios(abertas)[0].getTime() - INTERVALO_MS; // último horário que já passou
        if (Date.now() >= prox && prox > webUltimo) {
            webUltimo = prox;
            const { title, body } = await textoLembrete(abertas);
            const n = new Notification(title, { body, tag: 'equitrack-pendentes' });
            n.onclick = () => {
                window.focus();
                window.location.hash = '#/notificacoes';
            };
        }
    }, 60_000);
}

let sub: Subscription | undefined;
let assinatura = '';
let listenerPronto = false;

export function iniciarLembretes() {
    if (sub) return;
    if (nativo && !listenerPronto) {
        listenerPronto = true;
        void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
            const destino = a.notification.extra?.destino as string | undefined;
            if (destino) window.location.hash = `#${destino}`;
        });
    }
    sub = liveQuery(() => db.sessoes.toArray()).subscribe({
        next: (todas) => {
            const abertas = todas.filter(aberta).sort((a, b) => a.inicio.localeCompare(b.inicio));
            // só reagenda quando o conjunto de sessões pendentes muda
            const chave = abertas.map((s) => `${s.id}@${s.inicio}`).join('|');
            if (chave === assinatura) return;
            assinatura = chave;
            if (nativo) void agendarNativos(abertas).catch(() => {});
            else agendarWeb(abertas);
        },
    });
}

export async function pararLembretes() {
    sub?.unsubscribe();
    sub = undefined;
    assinatura = '';
    clearInterval(webTimer);
    if (nativo) await cancelarNativos();
}
