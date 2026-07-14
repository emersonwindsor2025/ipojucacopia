import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

// Páginas de entrada carregadas de forma imediata (rota inicial)
import Login from "./pages/Login";

// Demais páginas com code-splitting: cada rota vira um chunk separado,
// reduzindo drasticamente o bundle inicial.
const Index = lazy(() => import("./pages/Index"));
const Cadastro = lazy(() => import("./pages/Cadastro"));
const CadastroEmpresa = lazy(() => import("./pages/CadastroEmpresa"));
const CandidatoDashboard = lazy(() => import("./pages/CandidatoDashboard"));
const EmpresaDashboard = lazy(() => import("./pages/EmpresaDashboard"));
const SecretariaDashboard = lazy(() => import("./pages/SecretariaDashboard"));
const AtivarConta = lazy(() => import("./pages/AtivarConta"));
const Instalar = lazy(() => import("./pages/Instalar"));
const MutiraoSuape = lazy(() => import("./pages/MutiraoSuape"));
const MutiraoStatus = lazy(() => import("./pages/MutiraoStatus"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AvaliacaoComportamental = lazy(() => import("./pages/AvaliacaoComportamental"));
const Manual = lazy(() => import("./pages/Manual"));
const Treinamento = lazy(() => import("./pages/Treinamento"));
const Status = lazy(() => import("./pages/Status"));
const AtendimentoNovo = lazy(() => import("./pages/AtendimentoNovo"));
const AtendimentosHistorico = lazy(() => import("./pages/AtendimentosHistorico"));
const AtendimentosDesempenho = lazy(() => import("./pages/AtendimentosDesempenho"));
const NpsResponder = lazy(() => import("./pages/NpsResponder"));
const Triagem = lazy(() => import("./pages/Triagem"));
const TriagemAdmin = lazy(() => import("./pages/TriagemAdmin"));
const TriagemCbo = lazy(() => import("./pages/TriagemCbo"));
const NotFound = lazy(() => import("./pages/NotFound"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));

const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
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
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
