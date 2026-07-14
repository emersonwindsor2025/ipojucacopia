import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Printer, X, Mail, Phone, MapPin, Award, Briefcase, GraduationCap, Languages, Car, User, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  perfil: any;
  areas?: { id: string; nome: string }[];
}

const ESCOLARIDADE_LABELS: Record<string, string> = {
  fundamental: "Ensino Fundamental",
  medio: "Ensino Médio",
  tecnico: "Curso Técnico",
  superior_incompleto: "Superior Incompleto",
  superior_completo: "Superior Completo",
  pos_graduacao: "Pós-Graduação",
  mestrado: "Mestrado",
  doutorado: "Doutorado",
};

export function CurriculoImprimivel({ open, onClose, perfil, areas }: Props) {
  const [margin, setMargin] = useState(12); // mm
  const [zoom, setZoom] = useState(0.85);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        window.print();
      }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    // Lock body scroll while open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open || !perfil) return null;

  const nome = perfil.nome_completo || perfil.como_chamar || "Candidato";
  const initials = nome.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase();
  const idade = perfil.data_nascimento
    ? Math.floor((Date.now() - new Date(perfil.data_nascimento).getTime()) / 31557600000)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-neutral-800 print:static print:bg-white">
      {/* Toolbar — hidden on print */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-700 bg-neutral-900 px-4 py-2.5 text-white print:hidden">
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium">Pré-visualização do CV · A4</p>
        </div>

        <div className="flex items-center gap-4">
          {/* Margin control */}
          <div className="flex items-center gap-2">
            <Maximize2 className="h-4 w-4 text-neutral-400" />
            <span className="text-xs text-neutral-300">Margens</span>
            <div className="w-32">
              <Slider
                min={0}
                max={30}
                step={1}
                value={[margin]}
                onValueChange={(v) => setMargin(v[0])}
              />
            </div>
            <span className="w-10 text-xs tabular-nums text-neutral-300">{margin}mm</span>
          </div>

          {/* Zoom control */}
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-white hover:bg-neutral-700" onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="w-12 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-white hover:bg-neutral-700" onClick={() => setZoom((z) => Math.min(2, z + 0.1))}>
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Button size="sm" onClick={() => window.print()} className="gap-2">
            <Printer className="h-4 w-4" /> Imprimir / Salvar PDF
          </Button>
          <Button size="sm" variant="ghost" className="text-white hover:bg-neutral-700" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Scrollable preview area */}
      <div className="flex-1 overflow-auto print:overflow-visible">
        <div className="flex min-h-full items-start justify-center py-8 print:p-0">
          <div
            id="cv-print-area"
            className="cv-sheet bg-white text-[#1a2332] shadow-2xl print:shadow-none"
            style={{
              width: "210mm",
              minHeight: "297mm",
              padding: `${margin}mm`,
              transform: `scale(${zoom})`,
              transformOrigin: "top center",
            }}
          >
            <div className="grid grid-cols-[35%_65%] min-h-[calc(297mm-var(--m)*2)]" style={{ ['--m' as any]: `${margin}mm` }}>
            {/* SIDEBAR */}
            <aside className="bg-[#1a2332] text-white p-8 print:p-6">
              <div className="mb-8 flex flex-col items-center text-center">
                <div className="mb-4 h-28 w-28 overflow-hidden rounded-full border-4 border-[#c9a86a] bg-[#2a3548] flex items-center justify-center">
                  {perfil.avatar_url ? (
                    <img src={perfil.avatar_url} alt={nome} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl font-bold text-[#c9a86a]">{initials}</span>
                  )}
                </div>
              </div>

              <Section title="Contato">
                {perfil.email && <Line icon={<Mail className="h-3.5 w-3.5" />} text={perfil.email} />}
                {perfil.telefone && <Line icon={<Phone className="h-3.5 w-3.5" />} text={perfil.telefone} />}
                {(perfil.endereco || perfil.bairro || perfil.cidade) && (
                  <Line
                    icon={<MapPin className="h-3.5 w-3.5" />}
                    text={[perfil.endereco, perfil.bairro, perfil.cidade].filter(Boolean).join(", ")}
                  />
                )}
              </Section>

              <Section title="Dados Pessoais">
                {idade !== null && <Line icon={<User className="h-3.5 w-3.5" />} text={`${idade} anos`} />}
                {perfil.cnh && <Line icon={<Car className="h-3.5 w-3.5" />} text={`CNH ${perfil.cnh}`} />}
                {perfil.is_pcd && <Line icon={<User className="h-3.5 w-3.5" />} text="PCD" />}
              </Section>

              {perfil.skills?.length > 0 && (
                <Section title="Competências">
                  <div className="flex flex-wrap gap-1.5">
                    {perfil.skills.map((s: string) => (
                      <span key={s} className="rounded border border-[#c9a86a]/40 bg-white/5 px-2 py-0.5 text-[10px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </Section>
              )}

              {perfil.idioma && (
                <Section title="Idiomas">
                  <Line icon={<Languages className="h-3.5 w-3.5" />} text={perfil.idioma} />
                </Section>
              )}

              {(perfil.canal_preferido || perfil.horario_preferido) && (
                <Section title="Disponibilidade">
                  {perfil.horario_preferido && (
                    <p className="text-xs capitalize">Horário: {perfil.horario_preferido}</p>
                  )}
                  {perfil.canal_preferido && (
                    <p className="text-xs capitalize">Contato: {perfil.canal_preferido}</p>
                  )}
                </Section>
              )}
            </aside>

            {/* MAIN */}
            <main className="p-8 print:p-6">
              <header className="mb-6 border-b-2 border-[#c9a86a] pb-4">
                <h1 className="text-3xl font-bold tracking-tight text-[#1a2332]">{nome}</h1>
                {perfil.area_atuacao_desejada && (
                  <p className="mt-1 text-sm font-medium uppercase tracking-[0.18em] text-[#c9a86a]">
                    {perfil.area_atuacao_desejada}
                  </p>
                )}
              </header>

              {perfil.experiencia_profissional && (
                <MainSection title="Experiência Profissional" icon={<Briefcase className="h-4 w-4" />}>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#3a4555]">
                    {perfil.experiencia_profissional}
                  </p>
                </MainSection>
              )}

              {(perfil.escolaridade || perfil.cursos_tecnicos) && (
                <MainSection title="Formação Acadêmica" icon={<GraduationCap className="h-4 w-4" />}>
                  {perfil.escolaridade && (
                    <p className="mb-2 text-sm font-semibold text-[#1a2332]">
                      {ESCOLARIDADE_LABELS[perfil.escolaridade] || perfil.escolaridade}
                    </p>
                  )}
                  {perfil.cursos_tecnicos && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#3a4555]">
                      {perfil.cursos_tecnicos}
                    </p>
                  )}
                </MainSection>
              )}

              {areas && areas.length > 0 && (
                <MainSection title="Áreas de Interesse" icon={<Award className="h-4 w-4" />}>
                  <div className="flex flex-wrap gap-1.5">
                    {areas.map((a) => (
                      <span
                        key={a.id}
                        className="rounded border border-[#1a2332]/15 bg-[#1a2332]/5 px-2.5 py-1 text-xs font-medium text-[#1a2332]"
                      >
                        {a.nome}
                      </span>
                    ))}
                  </div>
                </MainSection>
              )}

              {perfil.curso_desejado && (
                <MainSection title="Objetivos de Capacitação" icon={<Award className="h-4 w-4" />}>
                  <p className="text-sm text-[#3a4555]">Curso desejado: {perfil.curso_desejado}</p>
                </MainSection>
              )}

              <footer className="mt-8 border-t pt-3 text-[10px] text-muted-foreground">
                Currículo gerado em {new Date().toLocaleDateString("pt-BR")} via Hub Ipojuca
              </footer>
            </main>
            </div>
          </div>
        </div>
      </div>

      <style>{`
          .cv-sheet { width: 100%; }
          @media print {
            @page { size: A4; margin: 0; }
            body * { visibility: hidden !important; }
            #cv-print-area, #cv-print-area * { visibility: visible !important; }
            #cv-print-area {
              position: absolute !important;
              left: 0; top: 0;
              width: 210mm;
              min-height: 297mm;
              transform: none !important;
              box-shadow: none !important;
            }
          }
        `}</style>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#c9a86a]">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Line({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-2 text-xs leading-snug">
      <span className="mt-0.5 text-[#c9a86a]">{icon}</span>
      <span className="break-words">{text}</span>
    </div>
  );
}

function MainSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.15em] text-[#1a2332]">
        <span className="text-[#c9a86a]">{icon}</span>
        {title}
      </h2>
      <div className="pl-6">{children}</div>
    </section>
  );
}