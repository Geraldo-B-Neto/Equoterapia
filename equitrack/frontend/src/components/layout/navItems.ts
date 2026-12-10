import { IconName } from '../ui/Icon';

export const NAV_ITEMS: { to: string; label: string; icon: IconName; adminOnly?: boolean }[] = [
    { to: '/', label: 'Início', icon: 'home' },
    { to: '/sessoes', label: 'Sessões', icon: 'clipboard' },
    { to: '/praticantes', label: 'Praticantes', icon: 'people' },
    { to: '/cavalos', label: 'Cavalos', icon: 'horse' },
    { to: '/formularios', label: 'Formulários', icon: 'form' },
    { to: '/equoterapeutas', label: 'Equoterapeutas', icon: 'briefcase', adminOnly: true },
    { to: '/perfil', label: 'Meu perfil', icon: 'person' },
];
