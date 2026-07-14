import { lazy, Suspense, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { SecretariaSidebar } from "@/components/secretaria/SecretariaSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { SecretariaOverview } from "@/components/secretaria/SecretariaOverview";
import { SecretariaKanban } from "@/components/secretaria/SecretariaKanban";
import { SecretariaVagas } from "@/components/secretaria/SecretariaVagas";
import { SecretariaComunicacao } from "@/components/secretaria/SecretariaComunicacao";
import { SecretariaBase } from "@/components/secretaria/SecretariaBase";
const GeoHub = lazy(() => import("@/components/secretaria/GeoHub").then((m) => ({ default: m.GeoHub })));
import { InteligenciaEconomica } from "@/components/secretaria/InteligenciaEconomica";
import { DiagnosticoTerritorial } from "@/components/secretaria/DiagnosticoTerritorial";
import { CapitalHumano } from "@/components/secretaria/CapitalHumano";
import { InteligenciaFinanceira } from "@/components/secretaria/InteligenciaFinanceira";
import { InovacaoTecnologia } from "@/components/secretaria/InovacaoTecnologia";
import { ESGSustentabilidade } from "@/components/secretaria/ESGSustentabilidade";
import { GovernancaRelacionamento } from "@/components/secretaria/GovernancaRelacionamento";
import { DiagnosticoEcossistema } from "@/components/secretaria/DiagnosticoEcossistema";
import { CadeiasProdutivasModule } from "@/components/secretaria/CadeiasProdutivasModule";
import { OportunidadesBarreiras } from "@/components/secretaria/OportunidadesBarreiras";
import { QualificacaoCapacitacao } from "@/components/secretaria/QualificacaoCapacitacao";
import { Internacionalizacao } from "@/components/secretaria/Internacionalizacao";
import { IncentivosFiscais } from "@/components/secretaria/IncentivosFiscais";
import { AtracaoInvestimentos } from "@/components/secretaria/AtracaoInvestimentos";
import { PlataformaDigital } from "@/components/secretaria/PlataformaDigital";
import { CandidatosPanel } from "@/components/secretaria/CandidatosPanel";
import { ProgramasRecrutamento } from "@/components/secretaria/ProgramasRecrutamento";
import { DashboardExecutivo } from "@/components/secretaria/DashboardExecutivo";
import { MotorComunicacao } from "@/components/secretaria/MotorComunicacao";
import { SecretariaEAD } from "@/components/secretaria/SecretariaEAD";
import { CoachIAPanel } from "@/components/secretaria/CoachIAPanel";
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
import { AdminAuditoriaPanel } from "@/components/admin/AdminAuditoriaPanel";

export type SecretariaView =
  | "overview" | "executivo" | "kanban" | "vagas" | "comunicacao" | "base" | "candidatos"
  | "geohub" | "economia" | "territorial" | "capital" | "financeiro"
  | "inovacao" | "esg" | "governanca"
  | "ecossistema" | "cadeias" | "oportunidades" | "qualificacao"
  | "internacionalizacao" | "incentivos" | "investimentos" | "plataforma"
  | "programas" | "campanhas" | "ead" | "coach" | "admin" | "auditoria";

const VIEW_TITLES: Record<SecretariaView, string> = {
  overview: "Visão Geral",
  executivo: "Dashboard Executivo",
  kanban: "Pipeline de Candidatos",
  vagas: "Gestão de Vagas",
  comunicacao: "Comunicação",
  base: "Painel de Base",
  candidatos: "Candidatos",
  geohub: "GeoHub — Inteligência Territorial",
  economia: "Inteligência Econômica",
  territorial: "Diagnóstico Territorial",
  capital: "Capital Humano",
  financeiro: "Inteligência Financeira",
  inovacao: "Inovação & Tecnologia",
  esg: "ESG & Sustentabilidade",
  governanca: "Governança & Relacionamento",
  ecossistema: "Diagnóstico do Ecossistema",
  cadeias: "Cadeias Produtivas",
  oportunidades: "Oportunidades & Barreiras",
  qualificacao: "Qualificação & Capacitação",
  internacionalizacao: "Internacionalização",
  incentivos: "Incentivos Fiscais",
  investimentos: "Atração de Investimentos",
  plataforma: "Plataforma Digital",
  programas: "Programas & Recrutamento",
  campanhas: "Motor de Comunicação",
  ead: "EAD — Cursos e Capacitação",
  coach: "Coach IA — Desenvolvimento",
  admin: "Painel Administrativo",
  auditoria: "Auditoria & Acessos",
};

const ADMIN_ONLY_VIEWS: SecretariaView[] = [
  "geohub", "economia", "territorial", "capital", "financeiro", "inovacao",
  "ecossistema", "cadeias", "oportunidades",
  "qualificacao", "internacionalizacao", "incentivos", "investimentos", "esg", "governanca", "plataforma",
];

export default function SecretariaDashboard() {
  const { roles } = useAuth();
  const isAdmin = roles.includes("admin");
  const location = useLocation();
  const rawView: SecretariaView = location.pathname.includes("geohub")
    ? "geohub"
    : location.pathname.startsWith("/admin")
    ? "admin"
    : "overview";
  const safeView = !isAdmin && ADMIN_ONLY_VIEWS.includes(rawView) ? "overview" : rawView;
  const [view, setView] = useState<SecretariaView>(safeView);

  useEffect(() => {
    if (!isAdmin && ADMIN_ONLY_VIEWS.includes(view)) {
      setView("overview");
    }
  }, [view, isAdmin]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <SecretariaSidebar currentView={view} onViewChange={setView} />
        <div className="flex-1 flex flex-col">
          <header className="h-14 flex items-center border-b bg-card px-4 gap-3">
            <SidebarTrigger />
            <h1 className="text-lg font-semibold text-foreground">{VIEW_TITLES[view]}</h1>
          </header>
          <main className="flex-1 overflow-auto bg-background">
            {view === "overview" && <SecretariaOverview onNavigate={setView} />}
            {view === "executivo" && <DashboardExecutivo />}
            {view === "kanban" && <SecretariaKanban />}
            {view === "vagas" && <SecretariaVagas onOpenKanban={setView} />}
            {view === "comunicacao" && <SecretariaComunicacao />}
            {view === "base" && <SecretariaBase />}
            {view === "geohub" && (
              <Suspense fallback={<div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
                <GeoHub />
              </Suspense>
            )}
            {view === "economia" && <InteligenciaEconomica />}
            {view === "territorial" && <DiagnosticoTerritorial />}
            {view === "capital" && <CapitalHumano />}
            {view === "financeiro" && <InteligenciaFinanceira />}
            {view === "inovacao" && <InovacaoTecnologia />}
            {view === "esg" && <ESGSustentabilidade />}
            {view === "governanca" && <GovernancaRelacionamento />}
            {view === "ecossistema" && <DiagnosticoEcossistema />}
            {view === "cadeias" && <CadeiasProdutivasModule />}
            {view === "oportunidades" && <OportunidadesBarreiras />}
            {view === "qualificacao" && <QualificacaoCapacitacao />}
            {view === "internacionalizacao" && <Internacionalizacao />}
            {view === "incentivos" && <IncentivosFiscais />}
            {view === "investimentos" && <AtracaoInvestimentos />}
            {view === "plataforma" && <PlataformaDigital />}
            {view === "candidatos" && <CandidatosPanel />}
            {view === "programas" && <ProgramasRecrutamento />}
            {view === "campanhas" && <MotorComunicacao />}
            {view === "ead" && <SecretariaEAD />}
            {view === "coach" && <div className="p-6"><CoachIAPanel /></div>}
            {view === "admin" && (
              <Suspense fallback={<div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
                <AdminDashboard />
              </Suspense>
            )}
            {view === "auditoria" && <AdminAuditoriaPanel />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
