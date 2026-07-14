import { useState } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Users, Briefcase, Building2, Shield, MapPin, Brain, FileUp,
  Kanban, BarChart3, MessageSquare, Star, Search, Bell, Trophy,
  ArrowRight, ChevronRight, BookOpen, Sparkles, FileText, Eye,
  LayoutDashboard, Camera, UserCheck, GraduationCap, Target,
  Smartphone, HelpCircle, Menu, Download
} from "lucide-react";

const sections = [
  { id: "visao-geral", label: "Visão Geral", icon: BookOpen },
  { id: "candidato", label: "Para Candidatos", icon: Users },
  { id: "empresa", label: "Para Empresas", icon: Building2 },
  { id: "secretaria", label: "Para a Secretaria", icon: Shield },
  { id: "admin", label: "Administração", icon: BarChart3 },
  { id: "ead", label: "Hub EAD", icon: GraduationCap },
  { id: "coach", label: "Coach IA", icon: Brain },
  { id: "ia", label: "Inteligência Artificial", icon: Sparkles },
  { id: "lgpd", label: "Privacidade e LGPD", icon: Shield },
  { id: "faq", label: "Perguntas Frequentes", icon: HelpCircle },
];

function SectionTitle({ id, icon: Icon, children }: { id: string; icon: any; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-3 text-2xl font-bold text-foreground pt-8 pb-4 scroll-mt-20">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      {children}
    </h2>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2">{children}</div>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 mb-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-sm font-bold">
        {number}
      </div>
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{children}</p>
      </div>
    </div>
  );
}

export default function Manual() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      {/* Hero */}
      <div className="bg-primary px-4 py-12 text-primary-foreground text-center print:bg-transparent print:text-foreground print:py-6">
        <h1 className="text-3xl font-extrabold md:text-4xl">Manual da Plataforma HubConecta</h1>
        <p className="mt-3 text-base opacity-85 max-w-xl mx-auto">
          Guia completo para candidatos, empresas e equipe da secretaria.
        </p>
        <Button
          onClick={() => window.print()}
          variant="secondary"
          className="mt-4 print:hidden"
        >
          <Download className="h-4 w-4 mr-2" />
          Baixar PDF
        </Button>
      </div>

      <div className="container flex-1 flex gap-8 py-8 px-4 print:py-2 print:px-0">
        {/* Sidebar nav — desktop */}
        <nav className="hidden lg:block w-56 shrink-0 print:hidden">
          <div className="sticky top-4 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Sumário</p>
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <s.icon className="h-4 w-4" />
                {s.label}
              </a>
            ))}
          </div>
        </nav>

        {/* Mobile nav toggle */}
        <button
          className="lg:hidden fixed bottom-4 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg print:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Menu className="h-5 w-5" />
        </button>
        {menuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-background/95 flex flex-col items-center justify-center gap-3" onClick={() => setMenuOpen(false)}>
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="flex items-center gap-3 rounded-lg px-6 py-3 text-lg font-medium hover:bg-muted w-64">
                <s.icon className="h-5 w-5 text-primary" /> {s.label}
              </a>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 max-w-3xl">

          {/* ═══ VISÃO GERAL ═══ */}
          <SectionTitle id="visao-geral" icon={BookOpen}>Visão Geral</SectionTitle>
          <Card className="mb-6">
            <CardContent className="p-6 text-sm text-muted-foreground leading-relaxed space-y-3">
              <p>
                A <strong className="text-foreground">HubConecta</strong> é a plataforma oficial de empregabilidade da
                Prefeitura Municipal de Ipojuca, Pernambuco. Criada pela Secretaria de Desenvolvimento Econômico, ela conecta
                os trabalhadores da cidade às empresas do Complexo Industrial Portuário de Suape e região.
              </p>
              <p>
                A plataforma possui <strong className="text-foreground">quatro tipos de usuário</strong>:
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                {[
                  { icon: Users, label: "Candidato", desc: "Trabalhador buscando emprego ou qualificação" },
                  { icon: Building2, label: "Empresa", desc: "Empresa cadastrando vagas e recebendo candidatos" },
                  { icon: Shield, label: "Secretaria", desc: "Equipe da prefeitura que faz a triagem e encaminhamento" },
                  { icon: BarChart3, label: "Admin", desc: "Administrador geral com acesso a todas as funcionalidades" },
                ].map((r) => (
                  <div key={r.label} className="flex items-start gap-3 rounded-lg border p-3">
                    <r.icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-foreground">{r.label}</p>
                      <p className="text-xs">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ═══ CANDIDATO ═══ */}
          <SectionTitle id="candidato" icon={Users}>Para Candidatos</SectionTitle>

          <SubSection title="1. Cadastro">
            <p>O cadastro é gratuito e leva cerca de 5 minutos. É feito em 4 etapas:</p>
            <Step number={1} title="Quem sou eu">
              Nome completo, como prefere ser chamado, e-mail, senha, sexo, data de nascimento, telefone e endereço.
            </Step>
            <Step number={2} title="Minha formação">
              Escolaridade, cursos técnicos ou profissionalizantes, se está matriculado em algum curso, e idiomas.
            </Step>
            <Step number={3} title="Minha situação">
              Situação atual (empregado, desempregado, autônomo, estudante), área de atuação desejada, CNH, se é PCD, se tem MEI e interesse em empreender.
            </Step>
            <Step number={4} title="Meus planos">
              Interesse em cursos de qualificação, horário preferido para estudar e canal de contato preferido (WhatsApp ou e-mail).
            </Step>
            <p>
              Após o cadastro, o candidato é redirecionado ao seu painel pessoal. A verificação de e-mail é necessária para confirmar a conta.
            </p>
          </SubSection>

          <SubSection title="2. Ativação de Conta">
            <p>
              Candidatos que já foram cadastrados pela secretaria (via planilha ou presencialmente) podem ativar sua conta
              acessando <strong>/ativar-conta</strong>. Basta informar o e-mail já cadastrado e criar uma senha.
            </p>
          </SubSection>

          <SubSection title="3. Painel do Candidato">
            <p>Após o login, o candidato acessa seu painel com:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Resumo</strong> — Candidaturas ativas, etapa atual, score do perfil e interesse em cursos.</li>
              <li><strong>Foto de perfil</strong> — Upload de avatar diretamente pelo painel.</li>
              <li><strong>Minhas candidaturas</strong> — Acompanhe o progresso de cada candidatura com barra de progresso visual (Inscrito → Análise → Entrevista → Encaminhado → Contratado).</li>
              <li><strong>Oportunidades</strong> — Busque vagas abertas por área e candidate-se com um clique.</li>
              <li><strong>Meu perfil</strong> — Edite todos os seus dados, adicione ou remova skills, e atualize informações pessoais.</li>
              <li><strong>Notificações em tempo real</strong> — Receba alertas quando sua candidatura avançar de etapa.</li>
            </ul>
          </SubSection>

          <SubSection title="4. Importação de Currículo (PDF)">
            <p>
              O candidato pode enviar um currículo em PDF para preencher automaticamente seu perfil. A inteligência artificial
              extrai nome, telefone, e-mail, endereço, escolaridade, experiência profissional, skills, cursos, idiomas e CNH.
            </p>
            <p>
              O sistema também suporta <strong>PDFs com múltiplos currículos</strong> — a IA separa cada candidato automaticamente.
              Antes de salvar, o candidato pode revisar e editar todos os dados extraídos.
            </p>
            <p>
              Se o e-mail do currículo já existir no sistema, o candidato pode escolher entre <strong>atualizar o cadastro existente</strong>
              ou <strong>criar um novo registro</strong>.
            </p>
          </SubSection>

          <SubSection title="5. Avaliação de Perfil Comportamental">
            <p>
              O candidato pode realizar uma avaliação comportamental baseada nos métodos <strong>DISC</strong> e <strong>Big Five</strong>.
              São 68 questões (28 DISC + 40 Big Five) que levam cerca de 15 minutos.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>DISC</strong> — Classifica o perfil em: <Badge variant="outline" className="mx-1">Executor (D)</Badge> <Badge variant="outline" className="mx-1">Comunicador (I)</Badge> <Badge variant="outline" className="mx-1">Planejador (S)</Badge> <Badge variant="outline" className="mx-1">Analista (C)</Badge></li>
              <li><strong>Big Five</strong> — Mede Abertura, Conscienciosidade, Extroversão, Agradabilidade e Estabilidade emocional.</li>
              <li>O resultado mostra perfil primário e secundário, áreas ideais, pontos fortes e risco de turnover.</li>
              <li>A avaliação pode ser pausada e retomada a qualquer momento.</li>
              <li>É necessário consentimento LGPD antes de iniciar.</li>
            </ul>
          </SubSection>

          <SubSection title="6. Currículo Imprimível (A4 Executivo)">
            <p>
              No card "Meus dados" do painel do candidato, o botão <strong>Imprimir CV</strong> abre uma
              pré-visualização em tela cheia do currículo no formato A4, com layout moderno em duas colunas
              (faixa lateral escura com foto, contatos e skills + coluna principal com experiência e formação).
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Margens ajustáveis</strong> de 0 a 30 mm via slider na barra superior.</li>
              <li><strong>Zoom</strong> de 40% a 200% para revisar o layout antes de imprimir.</li>
              <li><strong>Atalhos:</strong> <kbd>Ctrl/Cmd + P</kbd> para imprimir, <kbd>ESC</kbd> para fechar.</li>
              <li>Saída otimizada para PDF (use "Salvar como PDF" na janela de impressão).</li>
            </ul>
          </SubSection>

          {/* ═══ EMPRESA ═══ */}
          <SectionTitle id="empresa" icon={Building2}>Para Empresas</SectionTitle>

          <SubSection title="1. Portal da Empresa">
            <p>A empresa acessa seu portal após o login, onde encontra:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Dashboard</strong> — Vagas publicadas, candidatos inscritos, encaminhados e taxa de assertividade.</li>
              <li><strong>Aba Vagas</strong> — Lista todas as vagas com status, quantidade de inscritos e encaminhados.</li>
              <li><strong>Aba Encaminhados</strong> — Veja candidatos encaminhados pela secretaria com score de IA, parecer e opção de registrar resultado.</li>
              <li><strong>Aba Histórico</strong> — Registro de todos os resultados (contratado/não contratado) com taxa de assertividade.</li>
              <li><strong>Aba Empresa</strong> — Dados cadastrais da empresa (nome, setor, descrição).</li>
            </ul>
          </SubSection>

          <SubSection title="2. Criação de Vagas (3 etapas)">
            <Step number={1} title="A vaga">
              Título do cargo, área, nível (aprendiz a especialista), modalidade (presencial/remoto/híbrido), faixa salarial, quantidade de vagas e descrição das atividades.
            </Step>
            <Step number={2} title="Perfil técnico">
              Escolaridade mínima, experiência mínima, cursos/certificações desejadas, ferramentas e softwares, CNH necessária e outros requisitos.
            </Step>
            <Step number={3} title="Perfil comportamental">
              A empresa seleciona o arquétipo ideal (Executor, Comunicador, Planejador ou Analista) e responde perguntas situacionais sobre o trabalho: se é individual ou em equipe, ritmo, liderança, imprevistos, contato com público e atenção a detalhes.
              Também pode adicionar benefícios e uma mensagem motivacional.
            </Step>
            <p>
              <strong>Novidade:</strong> As respostas da Etapa 3 agora geram automaticamente <strong>pesos DISC e Big Five</strong> para a vaga.
              O arquétipo define os pesos base (ex: Executor → D=5, I=2, S=2, C=3) e as respostas situacionais ajustam os traços Big Five
              (extroversão, consciência, abertura, agradabilidade e estabilidade emocional). Um <strong>resumo visual</strong> com barras de progresso
              mostra o "perfil ideal" gerado antes de finalizar a vaga. Esses pesos são usados pela IA para calcular o fit comportamental dos candidatos.
            </p>
          </SubSection>

          <SubSection title="3. CBO — Classificação Brasileira de Ocupações">
            <p>
              Toda profissão indicada ou solicitada em vagas e perfis de candidato agora é vinculada ao código <strong>CBO</strong> oficial.
              Em qualquer formulário de profissão (vaga, cadastro de candidato, edição, matching), use o componente de busca
              <strong> CBOCombobox</strong>: digite parte do título e selecione a ocupação correta.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>O <strong>código CBO</strong> é exibido ao lado do título da profissão em todas as visões (painel da empresa, secretaria, candidato e matching).</li>
              <li>Padroniza relatórios, exportações e cruzamento com bases públicas (CAGED, RAIS).</li>
              <li>Melhora a precisão do score de IA, pois a profissão é normalizada em todo o sistema.</li>
            </ul>
          </SubSection>

          <SubSection title="4. Registrar Resultado">
            <p>
              Quando um candidato encaminhado é entrevistado, a empresa registra o resultado:
              <strong> Contratado ✅</strong> ou <strong>Não contratado</strong>, com observação opcional.
              Isso alimenta a taxa de assertividade da plataforma.
            </p>
          </SubSection>

          {/* ═══ SECRETARIA ═══ */}
          <SectionTitle id="secretaria" icon={Shield}>Para a Secretaria</SectionTitle>

          <SubSection title="Visão geral">
            <p>
              O painel da secretaria é o coração operacional da plataforma. A equipe acessa um dashboard com sidebar
              contendo 6 módulos:
            </p>
          </SubSection>

          <div className="grid gap-3 sm:grid-cols-2 mb-6">
            {[
              { icon: LayoutDashboard, title: "Visão Geral", desc: "Métricas em tempo real: candidatos ativos, vagas abertas, entrevistas e contratações do mês. Alerta de candidatos aguardando triagem há mais de 48h." },
              { icon: Kanban, title: "Pipeline Kanban", desc: "Arraste candidaturas entre colunas: Inscrito → Análise → Entrevista → Encaminhado → Contratado → Descontinuado. Badge DISC no card. Botão 'Score IA' para calcular compatibilidade." },
              { icon: Briefcase, title: "Gestão de Vagas", desc: "Tabela com todas as vagas, empresa, área, status e inscritos. Botão para criar vaga rápida. Botão 'Briefing IA' para gerar resumo inteligente da vaga." },
              { icon: MessageSquare, title: "Comunicação", desc: "Central de mensagens e comunicação com candidatos e empresas." },
              { icon: BarChart3, title: "Painel de Base", desc: "Métricas avançadas, exportação de dados e importação em lote de currículos via PDF com IA." },
              { icon: MapPin, title: "GeoHub", desc: "Mapa interativo de Ipojuca com camadas de candidatos (por status), heatmap, área de interesse e raio de vagas. Filtros por situação e área." },
            ].map((m) => (
              <Card key={m.title}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <m.icon className="h-4 w-4 text-primary" />
                    <p className="font-semibold text-sm text-foreground">{m.title}</p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{m.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <SubSection title="Pipeline Kanban — Detalhes">
            <ul className="list-disc pl-5 space-y-1">
              <li>Cada card mostra nome, área desejada, badge DISC e score de IA.</li>
              <li>Ao clicar no card, abre o <strong>Drawer do Candidato</strong> com perfil completo, histórico e opções de ação.</li>
              <li>O score de IA analisa compatibilidade técnica e comportamental usando inteligência artificial.</li>
              <li>O resultado inclui: score técnico, score comportamental, score geral, pontos fortes, gaps, justificativa e recomendação.</li>
            </ul>
          </SubSection>

          <SubSection title="GeoHub — Inteligência Territorial">
            <ul className="list-disc pl-5 space-y-1">
              <li>Mapa interativo usando MapLibre com tiles do OpenStreetMap.</li>
              <li><strong>Camada de candidatos</strong> — Markers coloridos por situação (empregado=verde, desempregado=vermelho, etc.).</li>
              <li><strong>Heatmap</strong> — Visualização de concentração geográfica de candidatos.</li>
              <li><strong>Área de interesse</strong> — Polígono da região prioritária (Porto de Suape).</li>
              <li><strong>Raio de vaga</strong> — Busca candidatos dentro de X km de um ponto específico.</li>
              <li>Filtros por situação atual e área de atuação. Máximo de 500 markers para performance.</li>
              <li>LGPD: tooltip mostra apenas nome, apelido e área — nunca endereço completo.</li>
            </ul>
          </SubSection>

          <SubSection title="Importação em Lote de Currículos">
            <p>
              A secretaria pode fazer upload de PDFs com um ou múltiplos currículos. A IA separa cada candidato,
              extrai os dados e permite revisão individual antes de salvar. Detecção automática de duplicatas
              com opção de merge ou criação de novo registro.
            </p>
          </SubSection>

          <SubSection title="Hub EAD — Gestão de Cursos">
            <p>
              A secretaria gerencia todo o catálogo de cursos da plataforma através do módulo <strong>EAD</strong> na sidebar.
              Funcionalidades disponíveis:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Editor de cursos</strong> — CRUD completo: título, descrição, área de atuação, carga horária, capa e status (rascunho/publicado).</li>
              <li><strong>Módulos e aulas</strong> — Estrutura hierárquica com vídeos (YouTube, Vimeo ou upload), texto rico (markdown) e quizzes/avaliações.</li>
              <li><strong>Aba Métricas</strong> — KPIs de matrículas, taxa de conclusão, certificados emitidos e nota média. Gráficos de evolução e ranking de cursos.</li>
              <li><strong>Exportação CSV/PDF</strong> — Relatórios completos por curso e por matrícula, com template institucional "Hub Ipojuca".</li>
            </ul>
          </SubSection>

          <SubSection title="Coach IA — Painel da Secretaria">
            <p>
              Painel administrativo para acompanhar o agente de coaching que envia mensagens diárias aos candidatos. Inclui KPIs
              de mensagens enviadas no dia, taxa de leitura, candidatos ativos e botões para disparar manualmente os robôs
              (mensagem matinal e alertas inteligentes).
            </p>
          </SubSection>

          {/* ═══ ADMIN ═══ */}
          <SectionTitle id="admin" icon={BarChart3}>Administração</SectionTitle>

          <SubSection title="Painel Administrativo">
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Métricas globais</strong> — Total de candidatos, vagas, empresas e usuários do sistema.</li>
              <li><strong>Mapa de Impacto</strong> — Visualização rápida da região com link para o GeoHub completo.</li>
              <li><strong>Aba Candidatos</strong> — Tabela com nome, e-mail, área e status de todos os candidatos.</li>
              <li><strong>Aba Vagas</strong> — Todas as vagas com empresa, área e status.</li>
              <li><strong>Aba Empresas</strong> — Listagem de todas as empresas cadastradas.</li>
              <li><strong>Aba Usuários</strong> — Todos os user_roles (papéis) atribuídos no sistema.</li>
            </ul>
          </SubSection>

          {/* ═══ EAD ═══ */}
          <SectionTitle id="ead" icon={GraduationCap}>Hub EAD — Educação a Distância</SectionTitle>

          <SubSection title="O que é">
            <p>
              O <strong>Hub EAD</strong> é o ambiente de aprendizagem online da plataforma. Candidatos acessam cursos
              gratuitos de qualificação profissional, alinhados às áreas de atuação demandadas pelas empresas do polo.
            </p>
          </SubSection>

          <SubSection title="Para o Candidato">
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Catálogo de cursos</strong> — Aba "EAD" no dashboard, com filtros por área e nível.</li>
              <li><strong>Player de aulas</strong> — Vídeos, texto rico e quizzes interativos. Progresso salvo automaticamente.</li>
              <li><strong>Tipos de conteúdo</strong> — YouTube/Vimeo, upload de vídeo, markdown e avaliações.</li>
              <li><strong>Gamificação</strong> — XP por aula concluída, níveis, conquistas (badges) e ranking entre alunos.</li>
              <li><strong>Certificado de conclusão</strong> — Gerado em PDF automaticamente ao concluir 100% do curso e atingir nota mínima.</li>
              <li><strong>Recomendação por IA</strong> — Sugere cursos com base na área de interesse e vagas compatíveis com o perfil.</li>
            </ul>
          </SubSection>

          {/* ═══ COACH IA ═══ */}
          <SectionTitle id="coach" icon={Brain}>Coach IA — Agente de Desenvolvimento</SectionTitle>

          <SubSection title="O que é">
            <p>
              O <strong>Coach IA</strong> é um agente que acompanha diariamente o desenvolvimento do candidato. Analisa
              progresso nos cursos, perfil comportamental (DISC/Big Five) e atividade na plataforma para enviar mensagens
              personalizadas de motivação e direcionamento de carreira.
            </p>
          </SubSection>

          <SubSection title="Como funciona">
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Mensagem do dia</strong> — Card "Coach" no dashboard do candidato, atualizado todo dia às 7h (horário de Recife).</li>
              <li><strong>Alertas inteligentes</strong> — A cada 6h, detecta inatividade (3+ dias) ou marcos atingidos (conclusão de curso, novas vagas compatíveis).</li>
              <li><strong>Tom adaptativo</strong> — A IA escolhe o tom (motivacional empático ou direto e estratégico) com base no perfil comportamental do candidato.</li>
              <li><strong>Histórico</strong> — Todas as mensagens ficam registradas e podem ser revisitadas pelo candidato.</li>
              <li><strong>Geração sob demanda</strong> — O candidato pode pedir uma nova mensagem a qualquer momento.</li>
              <li><strong>Privacidade</strong> — Mensagens são in-app (sem envio externo) e seguem as políticas RLS por candidato.</li>
            </ul>
          </SubSection>

          {/* ═══ IA ═══ */}
          <SectionTitle id="ia" icon={Sparkles}>Inteligência Artificial</SectionTitle>

          <SubSection title="Recursos de IA da plataforma">
            <p>A HubConecta utiliza inteligência artificial em diversas funcionalidades:</p>
            <div className="space-y-3 pt-2">
              {[
                { title: "Score de Compatibilidade", desc: "Calcula score técnico (60%) e comportamental (40%) entre candidato e vaga. Retorna pontos fortes, gaps, justificativa e recomendação. Usa modelo Gemini 3 Flash." },
                { title: "Briefing Inteligente de Vaga", desc: "Gera resumo executivo da vaga com perfil ideal, requisitos e recomendações para a secretaria." },
                { title: "Importação de Currículo", desc: "Extrai dados estruturados de PDFs usando Gemini 2.5 Flash. Detecta múltiplos candidatos em um único arquivo." },
                { title: "Compatibilidade Comportamental", desc: "Compara perfil DISC/Big Five do candidato com perfil comportamental da vaga. Gera justificativa e perguntas de entrevista." },
                { title: "Cálculo de Perfil Comportamental", desc: "Função SQL que normaliza scores DISC/Big Five a partir das 68 questões respondidas. Deriva perfil primário, secundário, risco de turnover e áreas ideais." },
                { title: "Coach IA Diário", desc: "Agente que gera mensagens matinais personalizadas com base em progresso EAD (XP, percentual, badges) e perfil comportamental. Usa pg_cron para disparo às 7h." },
                { title: "Recomendação de Cursos EAD", desc: "Sugere trilhas de aprendizagem com base em área de interesse, perfil comportamental e vagas compatíveis com o candidato." },
              ].map((ai) => (
                <div key={ai.title} className="rounded-lg border p-3">
                  <p className="font-semibold text-foreground text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-secondary" /> {ai.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{ai.desc}</p>
                </div>
              ))}
            </div>
          </SubSection>

          {/* ═══ LGPD ═══ */}
          <SectionTitle id="lgpd" icon={Shield}>Privacidade e LGPD</SectionTitle>

          <SubSection title="Conformidade com a Lei Geral de Proteção de Dados">
            <ul className="list-disc pl-5 space-y-1">
              <li>Consentimento explícito é solicitado antes de iniciar a avaliação comportamental.</li>
              <li>O candidato pode solicitar exclusão dos dados comportamentais a qualquer momento.</li>
              <li>No GeoHub, apenas nome, apelido e área são exibidos — nunca endereço completo ou dados sensíveis.</li>
              <li>Empresas com acesso ao mapa veem apenas heatmap agregado, sem identificação individual.</li>
              <li>O mapa é exclusivo para roles secretaria e admin.</li>
              <li>Todas as tabelas possuem políticas de segurança em nível de linha (RLS) para garantir que cada usuário acesse apenas seus próprios dados.</li>
              <li>Roles são armazenados em tabela separada (user_roles), nunca no perfil do candidato.</li>
            </ul>
          </SubSection>

          {/* ═══ FAQ ═══ */}
          <SectionTitle id="faq" icon={HelpCircle}>Perguntas Frequentes</SectionTitle>

          <div className="space-y-4 mb-12">
            {[
              { q: "O cadastro é gratuito?", a: "Sim, o cadastro é totalmente gratuito para candidatos e empresas." },
              { q: "Como faço para me candidatar a uma vaga?", a: "Acesse seu painel, vá em 'Oportunidades', busque a vaga desejada e clique em 'Candidatar-se'." },
              { q: "A avaliação comportamental é obrigatória?", a: "Não é obrigatória, mas é altamente recomendada. Candidatos com avaliação têm melhor matching com vagas compatíveis." },
              { q: "Posso editar meu perfil depois do cadastro?", a: "Sim, acesse 'Meu perfil' no seu painel e edite qualquer informação." },
              { q: "Como a secretaria encaminha candidatos?", a: "A equipe da secretaria analisa perfis no Pipeline Kanban, calcula score de IA e arrasta os cards para a coluna 'Encaminhado'." },
              { q: "O que é o Score de IA?", a: "É uma pontuação de 0 a 100 que mede a compatibilidade entre o candidato e a vaga, considerando critérios técnicos (60%) e comportamentais (40%)." },
              { q: "Posso importar meu currículo em PDF?", a: "Sim! No seu painel, clique em 'Importar currículo em PDF'. A IA extrai os dados automaticamente para você revisar e salvar." },
              { q: "Meus dados estão seguros?", a: "Sim. A plataforma segue a LGPD com consentimento explícito, criptografia e políticas de acesso por role." },
              { q: "Como a empresa recebe os candidatos?", a: "Após a secretaria encaminhar, os candidatos aparecem na aba 'Encaminhados' do portal da empresa, com score e parecer." },
              { q: "Posso usar a plataforma pelo celular?", a: "Sim, a HubConecta é responsiva e funciona em qualquer dispositivo — celular, tablet ou computador." },
              { q: "Como acesso os cursos do Hub EAD?", a: "No seu painel, abra a aba 'EAD'. Você encontra o catálogo de cursos, pode se matricular gratuitamente e acompanhar progresso, XP, badges e certificados." },
              { q: "Como recebo o certificado de conclusão?", a: "Ao concluir 100% das aulas do curso e atingir a nota mínima nos quizzes, o certificado em PDF é gerado automaticamente e fica disponível no seu painel." },
              { q: "O que é o Coach IA?", a: "É um assistente que envia diariamente uma mensagem personalizada com base no seu progresso, perfil comportamental e oportunidades. Aparece no card 'Coach' do seu dashboard." },
              { q: "Posso desativar as mensagens do Coach?", a: "Sim, nas preferências do candidato você pode ajustar tom, horário ou desativar o agente. As mensagens são apenas in-app — não chegam por e-mail ou WhatsApp." },
            ].map((faq) => (
              <details key={faq.q} className="group rounded-lg border p-4">
                <summary className="flex cursor-pointer items-center justify-between font-medium text-sm text-foreground list-none">
                  {faq.q}
                  <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">{faq.a}</p>
              </details>
            ))}
          </div>

          {/* Footer CTA */}
          <Card className="mb-12 bg-primary/5 border-primary/20">
            <CardContent className="p-6 text-center">
              <p className="text-lg font-bold text-foreground mb-2">Pronto para começar?</p>
              <p className="text-sm text-muted-foreground mb-4">
                Cadastre-se gratuitamente e conecte-se às oportunidades de Ipojuca.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/cadastro" className="inline-flex items-center justify-center rounded-md bg-secondary px-6 py-2.5 text-sm font-medium text-secondary-foreground hover:bg-secondary/90">
                  Criar minha conta
                </Link>
                <Link to="/login" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-6 py-2.5 text-sm font-medium hover:bg-muted">
                  Já tenho conta — Entrar
                </Link>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>

      <Footer />
    </div>
  );
}
