import { somenteDigitos } from './format';

/** Regras comuns dos cadastros: todos os campos são obrigatórios. */
export const hoje = () => new Date().toISOString().slice(0, 10);

export function validarData(v: string, rotulo = 'a data de nascimento'): string | undefined {
    if (!v) return `Informe ${rotulo}.`;
    if (v > hoje()) return 'A data não pode estar no futuro.';
    return undefined;
}

export function validarTelefone(v: string): string | undefined {
    const d = somenteDigitos(v);
    if (!d) return 'Informe o telefone.';
    if (d.length < 10) return 'Telefone incompleto (DDD + número).';
    return undefined;
}

export const linhas = (texto: string) =>
    texto
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);

/** Rola até o primeiro campo com erro (depois que a tela redesenha). */
export const irParaPrimeiroErro = () =>
    setTimeout(() => document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
