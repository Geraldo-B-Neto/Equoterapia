import React from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import { Login } from './pages/Login/Login';
import { Home } from './pages/Home/Home';
import { SessoesList } from './pages/Sessoes/SessoesList';
import { SessaoNova } from './pages/Sessoes/SessaoNova';
import { SessaoAplicar } from './pages/Sessoes/SessaoAplicar';
import { SessaoDetalhe } from './pages/Sessoes/SessaoDetalhe';
import { SessaoRelatorio } from './pages/Sessoes/SessaoRelatorio';
import { PraticantesList } from './pages/Praticantes/PraticantesList';
import { PraticanteForm } from './pages/Praticantes/PraticanteForm';
import { PraticantePerfil } from './pages/Praticantes/PraticantePerfil';
import { CavalosList } from './pages/Cavalos/CavalosList';
import { CavaloForm } from './pages/Cavalos/CavaloForm';
import { CavaloPerfil } from './pages/Cavalos/CavaloPerfil';
import { EquoterapeutasList } from './pages/Equoterapeutas/EquoterapeutasList';
import { EquoterapeutaForm } from './pages/Equoterapeutas/EquoterapeutaForm';
import { EquoterapeutaPerfil } from './pages/Equoterapeutas/EquoterapeutaPerfil';
import { FormulariosList } from './pages/Formularios/FormulariosList';
import { FormularioPerguntas } from './pages/Formularios/FormularioPerguntas';
import { FormularioBuilder } from './pages/Formularios/FormularioBuilder';
import { Notificacoes } from './pages/Notificacoes/Notificacoes';

const Private: React.FC = () => {
    const { user } = useAuth();
    return user ? <Outlet /> : <Navigate to="/login" replace />;
};

const AdminOnly: React.FC = () => {
    const { isAdmin } = useAuth();
    return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
};

// HashRouter: funciona igual no navegador e dentro do APK (arquivos locais, sem servidor de rotas).
export const App: React.FC = () => (
    <AuthProvider>
        <HashRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<Private />}>
                    <Route path="/" element={<Home />} />

                    <Route path="/sessoes" element={<SessoesList />} />
                    <Route path="/sessoes/nova" element={<SessaoNova />} />
                    <Route path="/sessoes/:id" element={<SessaoDetalhe />} />
                    <Route path="/sessoes/:id/aplicar" element={<SessaoAplicar />} />
                    <Route path="/sessoes/:id/relatorio" element={<SessaoRelatorio />} />

                    <Route path="/praticantes" element={<PraticantesList />} />
                    <Route path="/praticantes/editar/:id" element={<PraticanteForm />} />
                    <Route path="/praticantes/:id" element={<PraticantePerfil />} />

                    <Route path="/cavalos" element={<CavalosList />} />
                    <Route path="/cavalos/editar/:id" element={<CavaloForm />} />
                    <Route path="/cavalos/:id" element={<CavaloPerfil />} />

                    <Route path="/formularios" element={<FormulariosList />} />
                    <Route path="/formularios/:id/perguntas" element={<FormularioPerguntas />} />

                    <Route path="/perfil" element={<EquoterapeutaPerfil proprio />} />
                    <Route path="/notificacoes" element={<Notificacoes />} />

                    <Route element={<AdminOnly />}>
                        <Route path="/equoterapeutas" element={<EquoterapeutasList />} />
                        <Route path="/praticantes/novo" element={<PraticanteForm />} />
                        <Route path="/cavalos/novo" element={<CavaloForm />} />
                        <Route path="/equoterapeutas/novo" element={<EquoterapeutaForm />} />
                        <Route path="/equoterapeutas/editar/:id" element={<EquoterapeutaForm />} />
                        <Route path="/equoterapeutas/:id" element={<EquoterapeutaPerfil />} />
                        <Route path="/formularios/novo" element={<FormularioBuilder />} />
                        <Route path="/formularios/editar/:id" element={<FormularioBuilder />} />
                    </Route>
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </HashRouter>
    </AuthProvider>
);

export default App;
