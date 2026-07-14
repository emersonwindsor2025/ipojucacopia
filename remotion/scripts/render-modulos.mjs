import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.resolve(ROOT, "../public/modulos");
fs.mkdirSync(OUT_DIR, { recursive: true });

const MODULOS = [
  { perfil: "candidato", perfilLabel: "Candidato", indice: 1, id: "c1", titulo: "Bem-vindo ao HUB", duracao: "3 min", topicos: ["O que é o HUB Ipojuca", "Para quem é a plataforma", "Como ela funciona"] },
  { perfil: "candidato", perfilLabel: "Candidato", indice: 2, id: "c2", titulo: "Completando seu perfil", duracao: "5 min", topicos: ["Dados pessoais", "Escolaridade e cursos", "Áreas de interesse"] },
  { perfil: "candidato", perfilLabel: "Candidato", indice: 3, id: "c3", titulo: "Avaliação comportamental", duracao: "6 min", topicos: ["Como responder com sinceridade", "Tempo médio", "Como o resultado é usado"] },
  { perfil: "candidato", perfilLabel: "Candidato", indice: 4, id: "c4", titulo: "Candidatando-se a vagas", duracao: "4 min", topicos: ["Buscar vagas", "Acompanhar etapas", "Receber feedback"] },
  { perfil: "empresa", perfilLabel: "Empresa", indice: 1, id: "e1", titulo: "Cadastro e perfil da empresa", duracao: "8 min", topicos: ["Dados gerais e CNAE", "Localização", "Pessoas e ESG"] },
  { perfil: "empresa", perfilLabel: "Empresa", indice: 2, id: "e2", titulo: "Publicando uma vaga", duracao: "6 min", topicos: ["Descrição da vaga", "Arquétipo comportamental", "Requisitos técnicos"] },
  { perfil: "empresa", perfilLabel: "Empresa", indice: 3, id: "e3", titulo: "Triagem inteligente", duracao: "5 min", topicos: ["Score técnico", "Score comportamental", "Pontos fortes e gaps"] },
  { perfil: "empresa", perfilLabel: "Empresa", indice: 4, id: "e4", titulo: "Agendando entrevistas", duracao: "4 min", topicos: ["Marcar entrevista", "Registrar parecer", "Contratar candidato"] },
  { perfil: "secretaria", perfilLabel: "Secretaria", indice: 1, id: "s1", titulo: "Visão geral do painel", duracao: "5 min", topicos: ["Overview", "Kanban", "Comunicação"] },
  { perfil: "secretaria", perfilLabel: "Secretaria", indice: 2, id: "s2", titulo: "Gestão de candidatos", duracao: "7 min", topicos: ["Filtros avançados", "Drawer de candidato", "Encaminhamento para vagas"] },
  { perfil: "secretaria", perfilLabel: "Secretaria", indice: 3, id: "s3", titulo: "GeoHub e análise territorial", duracao: "8 min", topicos: ["Camadas do mapa", "Busca por raio", "Diagnóstico territorial"] },
  { perfil: "secretaria", perfilLabel: "Secretaria", indice: 4, id: "s4", titulo: "Inteligência econômica", duracao: "6 min", topicos: ["APLs", "Atração de investimentos", "Indicadores"] },
  { perfil: "secretaria", perfilLabel: "Secretaria", indice: 5, id: "s5", titulo: "Importação massiva", duracao: "5 min", topicos: ["Importar CSV", "Importação de currículo via IA", "Ativação de contas"] },
  { perfil: "admin", perfilLabel: "Administrador", indice: 1, id: "a1", titulo: "Papéis e permissões", duracao: "5 min", topicos: ["admin, secretaria, empresa, candidato", "Tabela user_roles", "Boas práticas"] },
  { perfil: "admin", perfilLabel: "Administrador", indice: 2, id: "a2", titulo: "Segurança e RLS", duracao: "7 min", topicos: ["Políticas RLS por tabela", "Buckets privados x públicos", "Auditoria"] },
  { perfil: "admin", perfilLabel: "Administrador", indice: 3, id: "a3", titulo: "Catálogos e dados de referência", duracao: "5 min", topicos: ["Áreas de atuação", "Catálogo de cursos", "Naturezas jurídicas"] },
  { perfil: "admin", perfilLabel: "Administrador", indice: 4, id: "a4", titulo: "Monitoramento e logs", duracao: "4 min", topicos: ["audit_log", "Notificações", "Saúde do backend"] },
];

const onlyIds = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const list = onlyIds.length ? MODULOS.filter((m) => onlyIds.includes(m.id)) : MODULOS;

console.log(`Bundling… (${list.length} módulos)`);
const bundled = await bundle({
  entryPoint: path.resolve(ROOT, "src/index.ts"),
  webpackOverride: (c) => c,
});

const browser = await openBrowser("chrome", {
  browserExecutable: process.env.PUPPETEER_EXECUTABLE_PATH ?? "/bin/chromium",
  chromiumOptions: { args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] },
  chromeMode: "chrome-for-testing",
});

let i = 0;
for (const m of list) {
  i++;
  const out = path.join(OUT_DIR, `${m.id}.mp4`);
  if (fs.existsSync(out) && !process.argv.includes("--force")) {
    console.log(`[${i}/${list.length}] skip ${m.id} (já existe)`);
    continue;
  }
  const t0 = Date.now();
  const composition = await selectComposition({
    serveUrl: bundled, id: "module", puppeteerInstance: browser, inputProps: m,
  });
  await renderMedia({
    composition, serveUrl: bundled, codec: "h264",
    outputLocation: out, puppeteerInstance: browser, muted: true,
    concurrency: 1, inputProps: m,
  });
  console.log(`[${i}/${list.length}] ${m.id} ok (${((Date.now()-t0)/1000).toFixed(1)}s)`);
}

await browser.close({ silent: false });
console.log("Concluído.");