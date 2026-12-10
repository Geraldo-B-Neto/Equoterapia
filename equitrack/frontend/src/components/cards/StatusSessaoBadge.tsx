import React from 'react';
import { StatusSessao } from '../../types';
import { Badge } from '../ui/States';

export const STATUS_SESSAO_LABEL: Record<StatusSessao, string> = {
    EM_ANDAMENTO: 'Em andamento',
    PENDENTE: 'Pendente',
    CONCLUIDA: 'Concluída',
    CANCELADA: 'Cancelada',
};

export const StatusSessaoBadge: React.FC<{ status: StatusSessao }> = ({ status }) => (
    <Badge tone={status === 'CONCLUIDA' ? 'dark' : status === 'CANCELADA' ? 'gray' : 'red'}>Status: {STATUS_SESSAO_LABEL[status]}</Badge>
);
