import type { Step } from "react-joyride";

export type PerfilTreinamento = "candidato" | "empresa" | "secretaria" | "admin";

export interface Modulo {
  id: string;
  titulo: string;
  descricao: string;
  duracao: string;
  topicos: string[];
}

export interface Trilha {
  tituloPerfil: string;
  titulo: string;
  descricao: string;
  modulos: Modulo[];
}

export interface FAQ {
  pergunta: string;
  resposta: string;
}

export const trilhas: Record<PerfilTreinamento, Trilha> = {
  candidato: {
    tituloPerfil: "Candidato",
    titulo: "Sua jornada no HUB Ipojuca",
    descricao: "Aprenda a montar seu perfil, responder a avaliação comportamental e se candidatar a vagas.",
    modulos: [
      { id: "c1", titulo: "Bem-vindo ao HUB", descricao: "Conheça a plataforma e como ela conecta você a oportunidades.", duracao: "3 min",
        topicos: ["O que é o HUB Ipojuca", "Para quem é a plataforma", "Como ela funciona"] },
      { id: "c2", titulo: "Completando seu perfil", descricao: "Passo a passo para preencher dados, escolaridade e experiência.", duracao: "5 min",
        topicos: ["Dados pessoais", "Escolaridade e cursos", "Áreas de interesse"] },
      { id: "c3", titulo: "Avaliação comportamental", descricao: "Entenda como o teste DISC/Big Five funciona e por que é importante.", duracao: "6 min",
        topicos: ["Como responder com sinceridade", "Tempo médio", "Como o resultado é usado"] },
      { id: "c4", titulo: "Candidatando-se a vagas", descricao: "Como encontrar vagas compatíveis e acompanhar suas candidaturas.", duracao: "4 min",
        topicos: ["Buscar vagas", "Acompanhar etapas", "Receber feedback"] },
      { id: "c5", titulo: "Hub EAD e Gamificação", descricao: "Faça cursos gratuitos, ganhe XP, badges e certificados.", duracao: "5 min",
        topicos: ["Catálogo e matrícula", "Player de aulas e quizzes", "XP, níveis e ranking", "Certificado em PDF"] },
      { id: "c6", titulo: "Coach IA: seu mentor diário", descricao: "Entenda as mensagens do agente que acompanha sua evolução.", duracao: "3 min",
        topicos: ["Mensagem matinal às 7h", "Alertas inteligentes", "Tom adaptativo ao seu perfil", "Histórico de mensagens"] },
      { id: "c7", titulo: "Currículo imprimível A4", descricao: "Gere seu CV executivo direto do painel, com pré-visualização e ajuste de margens.", duracao: "3 min",
        topicos: ["Botão 'Imprimir CV' no card Meus dados", "Pré-visualização A4 em tela cheia", "Margens (0-30mm) e zoom (40-200%)", "Atalhos Ctrl+P e ESC", "Salvar como PDF"] },
    ],
  },
  empresa: {
    tituloPerfil: "Empresa",
    titulo: "Capacitação para empresas parceiras",
    descricao: "Aprenda a completar o perfil da empresa, publicar vagas e selecionar candidatos.",
    modulos: [
      { id: "e1", titulo: "Cadastro e perfil da empresa", descricao: "Preencha os 8 módulos do perfil para liberar todas as funcionalidades.", duracao: "8 min",
        topicos: ["Dados gerais e CNAE", "Localização", "Pessoas e ESG"] },
      { id: "e2", titulo: "Publicando uma vaga", descricao: "Como criar vagas com perfil técnico e comportamental.", duracao: "6 min",
        topicos: ["Descrição da vaga", "Arquétipo comportamental", "Requisitos técnicos"] },
      { id: "e3", titulo: "Triagem inteligente", descricao: "Entenda o score de IA e como interpretar matches.", duracao: "5 min",
        topicos: ["Score técnico", "Score comportamental", "Pontos fortes e gaps"] },
      { id: "e4", titulo: "Agendando entrevistas", descricao: "Fluxo de entrevista e atualização de etapas.", duracao: "4 min",
        topicos: ["Marcar entrevista", "Registrar parecer", "Contratar candidato"] },
      { id: "e5", titulo: "Candidatos com formação EAD", descricao: "Identifique candidatos certificados pelos cursos do Hub.", duracao: "3 min",
        topicos: ["Badge de certificação", "Cursos concluídos no perfil", "Filtro por trilha EAD"] },
      { id: "e6", titulo: "CBO em vagas e profissões", descricao: "Toda profissão é vinculada ao código CBO oficial para padronização e analytics.", duracao: "3 min",
        topicos: ["Busca por CBOCombobox", "Código exibido ao lado do título", "Padroniza relatórios e CAGED/RAIS", "Melhora a precisão do matching de IA"] },
    ],
  },
  secretaria: {
    tituloPerfil: "Secretaria",
    titulo: "Operação da Secretaria de Desenvolvimento",
    descricao: "Gestão de candidatos, vagas, GeoHub e inteligência econômica.",
    modulos: [
      { id: "s1", titulo: "Visão geral do painel", descricao: "Tour pelos módulos da Secretaria.", duracao: "5 min",
        topicos: ["Overview", "Kanban", "Comunicação"] },
      { id: "s2", titulo: "Gestão de candidatos", descricao: "Como buscar, filtrar e encaminhar candidatos.", duracao: "7 min",
        topicos: ["Filtros avançados", "Drawer de candidato", "Encaminhamento para vagas"] },
      { id: "s3", titulo: "GeoHub e análise territorial", descricao: "Use o mapa para análises por raio e distrito.", duracao: "8 min",
        topicos: ["Camadas do mapa", "Busca por raio", "Diagnóstico territorial"] },
      { id: "s4", titulo: "Inteligência econômica", descricao: "Painéis de cadeias produtivas, ESG e capital humano.", duracao: "6 min",
        topicos: ["APLs", "Atração de investimentos", "Indicadores"] },
      { id: "s5", titulo: "Importação massiva", descricao: "Como importar bases de candidatos e empresas.", duracao: "5 min",
        topicos: ["Importar CSV", "Importação de currículo via IA", "Ativação de contas"] },
      { id: "s6", titulo: "Hub EAD — Gestão de cursos", descricao: "Crie cursos, módulos, quizzes e acompanhe métricas.", duracao: "7 min",
        topicos: ["Editor de cursos e módulos", "Tipos de conteúdo (vídeo, texto, quiz)", "Métricas e exportação CSV/PDF", "Certificados automáticos"] },
      { id: "s7", titulo: "Coach IA — Painel administrativo", descricao: "Acompanhe o agente diário e dispare mensagens manualmente.", duracao: "4 min",
        topicos: ["KPIs de envios e leitura", "Disparo manual matinal", "Alertas inteligentes a cada 6h"] },
      { id: "s8", titulo: "CBO em cadastros e vagas", descricao: "Padronização de profissões via Classificação Brasileira de Ocupações.", duracao: "4 min",
        topicos: ["Uso do CBOCombobox em cadastro/edição de candidato", "Vagas com CBO obrigatório", "Visualização do código em listagens", "Cruzamento com bases públicas"] },
    ],
  },
  admin: {
    tituloPerfil: "Administrador",
    titulo: "Administração da plataforma",
    descricao: "Gestão de usuários, papéis, segurança e configurações globais.",
    modulos: [
      { id: "a1", titulo: "Papéis e permissões", descricao: "Como o RBAC funciona e quando atribuir cada papel.", duracao: "5 min",
        topicos: ["admin, secretaria, empresa, candidato", "Tabela user_roles", "Boas práticas"] },
      { id: "a2", titulo: "Segurança e RLS", descricao: "Princípios de segurança da plataforma.", duracao: "7 min",
        topicos: ["Políticas RLS por tabela", "Buckets privados x públicos", "Auditoria"] },
      { id: "a3", titulo: "Catálogos e dados de referência", descricao: "Gestão de áreas, cursos, CNAEs e distritos.", duracao: "5 min",
        topicos: ["Áreas de atuação", "Catálogo de cursos", "Naturezas jurídicas"] },
      { id: "a4", titulo: "Monitoramento e logs", descricao: "Como acompanhar uso e erros da plataforma.", duracao: "4 min",
        topicos: ["audit_log", "Notificações", "Saúde do backend"] },
      { id: "a5", titulo: "EAD e Coach IA — Visão admin", descricao: "Configuração global do Hub EAD e do agente Coach.", duracao: "5 min",
        topicos: ["Áreas de cursos", "Edge functions (coach-ia-diario, coach-ia-alertas)", "pg_cron e schedulers", "Auditoria de mensagens"] },
      { id: "a6", titulo: "Catálogo CBO", descricao: "Gestão da Classificação Brasileira de Ocupações usada em toda a plataforma.", duracao: "4 min",
        topicos: ["Tabela cbo_ocupacoes", "Atualização do catálogo oficial", "Uso pelo componente CBOCombobox", "Integração com vagas, perfis e matching"] },
    ],
  },
};

export const faqsPorPerfil: Record<PerfilTreinamento, FAQ[]> = {
  candidato: [
    { pergunta: "Como ativo minha conta?", resposta: "Após o cadastro, você receberá um link por e-mail ou WhatsApp. Clique nele e crie sua senha." },
    { pergunta: "Preciso fazer a avaliação comportamental?", resposta: "É opcional, mas vagas que pedem perfil comportamental usarão esse resultado para te ranquear melhor." },
    { pergunta: "Como sei se fui selecionado?", resposta: "Você recebe uma notificação no painel e por WhatsApp quando a empresa atualiza sua candidatura." },
    { pergunta: "Posso me candidatar a várias vagas?", resposta: "Sim, sem limite. Recomendamos focar nas vagas com maior compatibilidade." },
    { pergunta: "Os cursos do Hub EAD são gratuitos?", resposta: "Sim, todos os cursos são gratuitos. Você acumula XP, badges e recebe certificado em PDF ao concluir." },
    { pergunta: "Quem é o Coach IA?", resposta: "É um agente que envia uma mensagem motivacional todo dia às 7h e alertas quando você fica inativo ou conclui marcos importantes. Aparece no card 'Coach' do dashboard." },
    { pergunta: "Como imprimo meu currículo?", resposta: "No painel, clique em 'Imprimir CV' no card 'Meus dados'. Abre uma pré-visualização A4 em tela cheia onde você ajusta margens (0-30mm) e zoom (40-200%) antes de imprimir ou salvar como PDF (Ctrl+P)." },
  ],
  empresa: [
    { pergunta: "Por que preciso completar o perfil da empresa?", resposta: "Os 8 módulos liberam recursos de matching e análise. Sem eles, suas vagas têm menor visibilidade." },
    { pergunta: "Como funciona o score de IA?", resposta: "O score combina 60% técnico (skills, cursos, experiência) e 40% comportamental (DISC/Big Five)." },
    { pergunta: "Posso editar uma vaga depois de publicar?", resposta: "Sim, basta acessar a vaga no painel e clicar em editar. Alterações ficam visíveis imediatamente." },
    { pergunta: "Os dados dos candidatos são compartilhados?", resposta: "Você só vê dados completos de candidatos que estão encaminhados para suas vagas." },
    { pergunta: "Vejo se o candidato fez cursos do Hub EAD?", resposta: "Sim. Cursos concluídos com certificado aparecem no perfil do candidato encaminhado, junto com a área e a nota final." },
    { pergunta: "Por que toda vaga pede um código CBO?", resposta: "O CBO (Classificação Brasileira de Ocupações) padroniza a profissão em toda a plataforma, melhora o matching de IA e permite cruzar dados com bases oficiais como CAGED e RAIS. Use o campo de busca para selecionar a ocupação correta." },
  ],
  secretaria: [
    { pergunta: "Como encaminho um candidato para uma vaga?", resposta: "Pelo Drawer do candidato, escolha a vaga e clique em encaminhar. A empresa recebe automaticamente." },
    { pergunta: "O GeoHub tem limite de uso?", resposta: "Sim, há um throttle de RPC para proteger o banco. Use filtros para reduzir o volume da consulta." },
    { pergunta: "Posso exportar candidatos?", resposta: "Sim, use o botão exportar em qualquer listagem filtrada. O arquivo sai em CSV." },
    { pergunta: "Como funciona a importação de currículo via IA?", resposta: "Faça upload do PDF; a IA extrai os campos e você confirma antes de salvar." },
    { pergunta: "Como exporto métricas dos cursos EAD?", resposta: "No módulo EAD, aba 'Métricas', use os botões CSV ou PDF. O PDF sai com template institucional 'Hub Ipojuca'." },
    { pergunta: "Posso disparar o Coach IA manualmente?", resposta: "Sim. No painel Coach IA, há botões para disparar a mensagem matinal ou rodar os alertas inteligentes fora do agendamento automático." },
    { pergunta: "Como cadastro a profissão de um candidato corretamente?", resposta: "Sempre use o campo de busca CBO no cadastro/edição. Digite parte do nome da ocupação e selecione a opção oficial. O código CBO ficará vinculado e aparecerá em listagens, encaminhamentos e exportações." },
  ],
  admin: [
    { pergunta: "Onde atribuo papéis a um novo usuário?", resposta: "No painel Admin, seção Usuários, edite o usuário e selecione o papel desejado." },
    { pergunta: "Como auditar ações sensíveis?", resposta: "A tabela audit_log registra alterações em registros críticos; você pode consultá-la pelo painel." },
    { pergunta: "É seguro tornar um bucket público?", resposta: "Só para conteúdo realmente público (ex: avatares). Documentos sensíveis devem ficar em buckets privados com URLs assinadas." },
    { pergunta: "Como rodo o scan de segurança?", resposta: "Acesse a aba Segurança do projeto e clique em rodar verificação. Findings ignorados precisam de justificativa." },
  ],
};

const baseStep = (target: string, content: string, title?: string): Step =>
  ({ target, content, title } as Step);

export const tourPorPerfil: Record<PerfilTreinamento, Step[]> = {
  candidato: [
    baseStep("body", "Bem-vindo! Este é o seu painel de candidato.", "Olá 👋"),
    baseStep("body", "Aqui você completa seu perfil, faz a avaliação comportamental e acompanha suas candidaturas."),
    baseStep("body", "Vagas compatíveis aparecem no topo, com base no seu perfil técnico e comportamental."),
  ],
  empresa: [
    baseStep("body", "Este é o painel da sua empresa.", "Boas-vindas"),
    baseStep("body", "Comece completando os 8 módulos do perfil para liberar todas as funcionalidades."),
    baseStep("body", "Em seguida, publique vagas e acompanhe candidaturas ranqueadas por IA."),
  ],
  secretaria: [
    baseStep("body", "Bem-vindo ao painel da Secretaria.", "Operação"),
    baseStep("body", "Use o menu lateral para acessar candidatos, vagas, GeoHub e inteligência econômica."),
    baseStep("body", "O Kanban mostra o funil de encaminhamentos por empresa."),
  ],
  admin: [
    baseStep("body", "Você está no painel de Administração.", "Admin"),
    baseStep("body", "Aqui você gerencia papéis, catálogos e configurações globais."),
    baseStep("body", "A aba Segurança concentra o monitoramento de findings e RLS."),
  ],
};