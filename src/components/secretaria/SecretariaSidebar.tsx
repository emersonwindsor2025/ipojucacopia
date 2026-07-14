import {
  LayoutDashboard, Kanban, Briefcase, MessageSquare, BarChart3, LogOut, MapPin,
  TrendingUp, Globe, Users, DollarSign, Cpu, Leaf, Handshake, Building2, Link2,
  Lightbulb, GraduationCap, Plane, Receipt, Landmark, Monitor, Gauge, Send, BookOpen, Bot, Shield, Activity, Headphones, History,
  ClipboardList, Percent
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import type { SecretariaView } from "@/pages/SecretariaDashboard";

const operacionalItems = [
  { key: "overview" as SecretariaView, title: "Visão Geral", icon: LayoutDashboard },
  { key: "executivo" as SecretariaView, title: "Dashboard Executivo", icon: Gauge },
  { key: "kanban" as SecretariaView, title: "Pipeline Kanban", icon: Kanban },
  { key: "vagas" as SecretariaView, title: "Gestão de Vagas", icon: Briefcase },
  { key: "comunicacao" as SecretariaView, title: "Comunicação", icon: MessageSquare },
  { key: "base" as SecretariaView, title: "Painel de Base", icon: BarChart3 },
  { key: "candidatos" as SecretariaView, title: "Candidatos", icon: Users },
  { key: "programas" as SecretariaView, title: "Programas & Recrutamento", icon: Handshake },
  { key: "campanhas" as SecretariaView, title: "Motor de Comunicação", icon: Send },
  { key: "ead" as SecretariaView, title: "EAD — Cursos", icon: BookOpen },
  { key: "coach" as SecretariaView, title: "Coach IA", icon: Bot },
];

const adminItems = [
  { key: "admin" as SecretariaView, title: "Painel Admin", icon: Shield },
  { key: "auditoria" as SecretariaView, title: "Auditoria & Acessos", icon: History },
];

const visoesItems = [
  { path: "/candidato", title: "Visão Candidato", icon: Users },
  { path: "/empresa", title: "Visão Empresa", icon: Building2 },
  { path: "/secretaria", title: "Visão Secretaria", icon: LayoutDashboard },
];

const inteligenciaItems = [
  { key: "ecossistema" as SecretariaView, title: "Diagnóstico Ecossistema", icon: Building2 },
  { key: "cadeias" as SecretariaView, title: "Cadeias Produtivas", icon: Link2 },
  { key: "oportunidades" as SecretariaView, title: "Oportunidades & Barreiras", icon: Lightbulb },
  { key: "geohub" as SecretariaView, title: "GeoHub", icon: MapPin },
  { key: "economia" as SecretariaView, title: "Inteligência Econômica", icon: TrendingUp },
  { key: "territorial" as SecretariaView, title: "Diagnóstico Territorial", icon: Globe },
  { key: "capital" as SecretariaView, title: "Capital Humano", icon: Users },
  { key: "financeiro" as SecretariaView, title: "Inteligência Financeira", icon: DollarSign },
  { key: "inovacao" as SecretariaView, title: "Inovação & Tecnologia", icon: Cpu },
];

const estrategiaItems = [
  { key: "qualificacao" as SecretariaView, title: "Qualificação & Capacitação", icon: GraduationCap },
  { key: "incentivos" as SecretariaView, title: "Incentivos Fiscais", icon: Receipt },
  { key: "investimentos" as SecretariaView, title: "Atração de Investimentos", icon: Landmark },
  { key: "internacionalizacao" as SecretariaView, title: "Internacionalização", icon: Plane },
  { key: "esg" as SecretariaView, title: "ESG & Sustentabilidade", icon: Leaf },
  { key: "governanca" as SecretariaView, title: "Governança & Relacionamento", icon: Handshake },
  { key: "plataforma" as SecretariaView, title: "Plataforma Digital", icon: Monitor },
];

interface Props {
  currentView: SecretariaView;
  onViewChange: (v: SecretariaView) => void;
}

function MenuGroup({ label, items, currentView, onViewChange, collapsed }: {
  label: string;
  items: typeof operacionalItems;
  currentView: SecretariaView;
  onViewChange: (v: SecretariaView) => void;
  collapsed: boolean;
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{!collapsed && label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.key}>
              <SidebarMenuButton
                onClick={() => onViewChange(item.key)}
                isActive={currentView === item.key}
                tooltip={item.title}
              >
                <item.icon className="h-4 w-4" />
                {!collapsed && <span>{item.title}</span>}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function SecretariaSidebar({ currentView, onViewChange }: Props) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { signOut, roles } = useAuth();
  const isAdmin = roles.includes("admin");
  const isAtendenteOnly =
    roles.includes("atendente") &&
    !roles.includes("secretaria") &&
    !roles.includes("admin");

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {!collapsed && (
              <span className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded bg-sidebar-primary text-sidebar-primary-foreground text-xs font-bold">HC</span>
                Secretaria
              </span>
            )}
          </SidebarGroupLabel>
        </SidebarGroup>
        {!isAtendenteOnly && (
          <MenuGroup label="Operacional" items={operacionalItems} currentView={currentView} onViewChange={onViewChange} collapsed={collapsed} />
        )}
        <SidebarGroup>
          <SidebarGroupLabel>{!collapsed && "Triagem"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Triagem de Vagas">
                  <Link to="/triagem">
                    <ClipboardList className="h-4 w-4" />
                    {!collapsed && <span>Triagem de Vagas</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Cobertura de Perfis">
                  <Link to="/triagem/admin">
                    <Percent className="h-4 w-4" />
                    {!collapsed && <span>Cobertura de Perfis</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>{!collapsed && "Plataforma"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Novo Atendimento">
                  <Link to="/atendimentos/novo">
                    <Headphones className="h-4 w-4" />
                    {!collapsed && <span>Novo Atendimento</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Histórico de Atendimentos">
                  <Link to="/atendimentos/historico">
                    <History className="h-4 w-4" />
                    {!collapsed && <span>Histórico de Atendimentos</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {!isAtendenteOnly && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Desempenho de Atendimentos">
                    <Link to="/atendimentos/desempenho">
                      <Gauge className="h-4 w-4" />
                      {!collapsed && <span>Desempenho de Atendimentos</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Status da Plataforma">
                  <Link to="/status">
                    <Activity className="h-4 w-4" />
                    {!collapsed && <span>Status da Plataforma</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {isAdmin && (
          <>
            <MenuGroup label="Administração" items={adminItems} currentView={currentView} onViewChange={onViewChange} collapsed={collapsed} />
            <SidebarGroup>
              <SidebarGroupLabel>{!collapsed && "Visões de Usuário"}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visoesItems.map((item) => (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton asChild tooltip={item.title}>
                        <Link to={item.path}>
                          <item.icon className="h-4 w-4" />
                          {!collapsed && <span>{item.title}</span>}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <MenuGroup label="Inteligência" items={inteligenciaItems} currentView={currentView} onViewChange={onViewChange} collapsed={collapsed} />
            <MenuGroup label="Estratégia" items={estrategiaItems} currentView={currentView} onViewChange={onViewChange} collapsed={collapsed} />
          </>
        )}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} tooltip="Sair">
              <LogOut className="h-4 w-4" />
              {!collapsed && <span>Sair</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
