import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

import Login from "./pages/Login";
import Index from "./pages/Index";
import Cadastro from "./pages/Cadastro";
import CadastroEmpresa from "./pages/CadastroEmpresa";
import CandidatoDashboard from "./pages/CandidatoDashboard";
import EmpresaDashboard from "./pages/EmpresaDashboard";
import SecretariaDashboard from "./pages/SecretariaDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AtivarConta from "./pages/AtivarConta";
import Instalar from "./pages/Instalar";
import MutiraoSuape from "./pages/MutiraoSuape";
import MutiraoStatus from "./pages/MutiraoStatus";
import ResetPassword from "./pages/ResetPassword";
import AvaliacaoComportamental from "./pages/AvaliacaoComportamental";
import Manual from "./pages/Manual";
import Treinamento from "./pages/Treinamento";
import Status from "./pages/Status";
import AtendimentoNovo from "./pages/AtendimentoNovo";
import AtendimentosHistorico from "./pages/AtendimentosHistorico";
import AtendimentosDesempenho from "./pages/AtendimentosDesempenho";
import NpsResponder from "./pages/NpsResponder";
import Triagem from "./pages/Triagem";
import TriagemAdmin from "./pages/TriagemAdmin";
import TriagemCbo from "./pages/TriagemCbo";
import NotFound from "./pages/NotFound";
import OAuthConsent from "./pages/OAuthConsent";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/inicio" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/cadastro" element={<Cadastro />} />
            <Route path="/cadastro-empresa" element={<CadastroEmpresa />} />
            <Route path="/ativar-conta" element={<AtivarConta />} />
            <Route path="/instalar" element={<Instalar />} />
            <Route path="/mutirao-suape" element={<MutiraoSuape />} />
            <Route path="/mutirao-suape/status" element={<MutiraoStatus />} />
            <Route path="/nps/:token" element={<NpsResponder />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route
              path="/candidato"
              element={
                <ProtectedRoute allowedRoles={["candidato", "admin"]}>
                  <CandidatoDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/candidato/avaliacao-comportamental"
              element={
                <ProtectedRoute allowedRoles={["candidato", "admin"]}>
                  <AvaliacaoComportamental />
                </ProtectedRoute>
              }
            />
            <Route
              path="/empresa"
              element={
                <ProtectedRoute allowedRoles={["empresa", "admin"]}>
                  <EmpresaDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/secretaria"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin"]}>
                  <SecretariaDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/secretaria/geohub"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin"]}>
                  <SecretariaDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <SecretariaDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="/manual" element={<Manual />} />
            <Route
              path="/status"
              element={
                <ProtectedRoute allowedRoles={["candidato", "empresa", "secretaria", "admin", "atendente"]}>
                  <Status />
                </ProtectedRoute>
              }
            />
            <Route
              path="/treinamento"
              element={
                <ProtectedRoute allowedRoles={["candidato", "empresa", "secretaria", "admin"]}>
                  <Treinamento />
                </ProtectedRoute>
              }
            />
            <Route
              path="/atendimentos/novo"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin", "atendente"]}>
                  <AtendimentoNovo />
                </ProtectedRoute>
              }
            />
            <Route
              path="/atendimentos/historico"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin", "atendente"]}>
                  <AtendimentosHistorico />
                </ProtectedRoute>
              }
            />
            <Route
              path="/atendimentos/desempenho"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin"]}>
                  <AtendimentosDesempenho />
                </ProtectedRoute>
              }
            />
            <Route
              path="/triagem"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin"]}>
                  <Triagem />
                </ProtectedRoute>
              }
            />
            <Route
              path="/triagem/admin"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin"]}>
                  <TriagemAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/triagem/cbo"
              element={
                <ProtectedRoute allowedRoles={["secretaria", "admin"]}>
                  <TriagemCbo />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
