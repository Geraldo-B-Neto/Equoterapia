/** Utilitários de formatação (pt-BR). */

export function idade(dataNascimento?: string | null): number | null {
    if (!dataNascimento) return null;
    const nasc = new Date(dataNascimento + (dataNascimento.length === 10 ? 'T00:00:00' : ''));
    if (isNaN(nasc.getTime())) return null;
    const hoje = new Date();
    let anos = hoje.getFullYear() - nasc.getFullYear();
    const m = hoje.getMonth() - nasc.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) anos--;
    return anos;
}

export const dataCurta = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
};

export const dataLonga = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso);
    return d.toLocaleDateString('pt-BR');
};

export const dataHora = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return `${dataCurta(iso)} - ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};

export const nascimentoEIdade = (iso?: string | null) => {
    const i = idade(iso);
    return iso ? `${dataLonga(iso)}${i !== null ? ` - ${i} ${i === 1 ? 'Ano' : 'Anos'}` : ''}` : '';
};

export function duracao(inicio: string, fim?: string | null) {
    const ms = (fim ? new Date(fim) : new Date()).getTime() - new Date(inicio).getTime();
    const totalMin = Math.max(0, Math.floor(ms / 60000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h >= 24) return `${Math.floor(h / 24)}d e ${h % 24}h (sessão não finalizada)`;
    return h ? `${h}h e ${String(m).padStart(2, '0')}m` : `${m} min`;
}

export const somenteDigitos = (v?: string | null) => (v ?? '').replace(/\D/g, '');

export function formatTelefone(v?: string | null) {
    const d = somenteDigitos(v).slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Link do WhatsApp (assume Brasil, DDI 55, quando o número não tem DDI). */
export function whatsappUrl(telefone?: string | null, texto?: string) {
    const d = somenteDigitos(telefone);
    if (!d) return null;
    const num = d.length <= 11 ? `55${d}` : d;
    return `https://wa.me/${num}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

export const primeiroNome = (nome: string) => nome.split(' ')[0];
export const doisNomes = (nome: string) => nome.split(' ').slice(0, 2).join(' ');

export const inicioDoMes = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
};

export const normalizar = (s: string) =>
    s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

/** Reduz e comprime uma foto para caber no banco local e no sync (≈ 512px, JPEG). */
export function comprimirImagem(file: File, max = 512, quality = 0.8): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = url;
    });
}
