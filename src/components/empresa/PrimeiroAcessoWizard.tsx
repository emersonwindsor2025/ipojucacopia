import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ChevronLeft, ChevronRight, CheckCircle2, Circle, Building2, MapPin, UserCircle, Users, TrendingUp, Lightbulb, Leaf, Handshake, FileText, AlertCircle, AlertTriangle } from "lucide-react";
import { EditarEmpresaForm } from "./EditarEmpresaForm";
import { EditarLocalizacao } from "./modulos/EditarLocalizacao";
import { EditarResponsavel } from "./modulos/EditarResponsavel";
import { EditarPessoas } from "./modulos/EditarPessoas";
import { EditarEconomico } from "./modulos/EditarEconomico";
import { EditarInovacao } from "./modulos/EditarInovacao";
import { EditarESG } from "./modulos/EditarESG";
import { EditarRelacionamento } from "./modulos/EditarRelacionamento";
import { EditarCNAE } from "./modulos/EditarCNAE";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  empresa: any;
  onConcluir: () => void;
}

export function PrimeiroAcessoWizard({ empresa, onConcluir }: Props) {
  const [step, setStep] = useState(0);

  // Verifica quais módulos já têm registro (define se "concluído")
  const { data: completos } = useQuery({
    queryKey: ["wizard-completos", empresa.id, empresa.pct_preenchimento],
    queryFn: async () => {
      const [loc, resp, cnae, pes, eco, ino, esg, rel] = await Promise.all([
        supabase.from("empresa_localizacao").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_responsavel").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_cnaes").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_pessoas").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_economico").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_inovacao").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_esg").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
        supabase.from("empresa_relacionamento").select("id", { head: true, count: "exact" }).eq("empresa_id", empresa.id),
      ]);
      return {
        dados: !!(empresa.nome && empresa.cnpj && empresa.setor),
        localizacao: (loc.count ?? 0) > 0,
        responsavel: (resp.count ?? 0) > 0,
        cnae: (cnae.count ?? 0) > 0,
        pessoas: (pes.count ?? 0) > 0,
        economico: (eco.count ?? 0) > 0,
        inovacao: (ino.count ?? 0) > 0,
        esg: (esg.count ?? 0) > 0,
        relacionamento: (rel.count ?? 0) > 0,
      };
    },
  });

  const STEPS = [
    { key: "dados", label: "Dados Gerais", icon: Building2, render: () => <EditarEmpresaForm empresa={empresa} /> },
    { key: "localizacao", label: "Localização", icon: MapPin, render: () => <EditarLocalizacao empresaId={empresa.id} /> },
    { key: "responsavel", label: "Responsável", icon: UserCircle, render: () => <EditarResponsavel empresaId={empresa.id} /> },
    { key: "cnae", label: "CNAE", icon: FileText, render: () => <EditarCNAE empresaId={empresa.id} /> },
    { key: "pessoas", label: "Pessoas & RH", icon: Users, render: () => <EditarPessoas empresaId={empresa.id} /> },
    { key: "economico", label: "Econômico", icon: TrendingUp, render: () => <EditarEconomico empresaId={empresa.id} /> },
    { key: "inovacao", label: "Inovação", icon: Lightbulb, render: () => <EditarInovacao empresaId={empresa.id} /> },
    { key: "esg", label: "ESG", icon: Leaf, render: () => <EditarESG empresaId={empresa.id} /> },
    { key: "relacionamento", label: "Relacionamento", icon: Handshake, render: () => <EditarRelacionamento empresaId={empresa.id} /> },
  ] as const;

  const completosCount = STEPS.filter((s) => (completos as any)?.[s.key]).length;
  const pct = Math.round((completosCount / STEPS.length) * 100);
  const tudoCompleto = completosCount === STEPS.length;
  const current = STEPS[step];
  const Icon = current.icon;
  const pendentes = STEPS.filter((s) => !(completos as any)?.[s.key]);
  const stepDone = !!(completos as any)?.[current.key];

  return (
    <div className="space-y-6">
      <Card className="border-secondary/30 bg-secondary/5">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-secondary" />
            <CardTitle className="text-xl">Bem-vindo(a) à HubConecta!</CardTitle>
          </div>
          <CardDescription>
            Para começar a publicar vagas e acessar candidatos qualificados, complete o perfil da sua empresa.
            Todas as seções abaixo são obrigatórias no primeiro acesso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium">Progresso</p>
            <span className="text-sm font-bold text-secondary">{completosCount} de {STEPS.length} concluídos</span>
          </div>
          <Progress value={pct} className="h-2" />
          <p className="mt-2 text-xs text-muted-foreground">{pct}% do perfil preenchido</p>
        </CardContent>
      </Card>

      {!tudoCompleto && (
        <Alert variant="default" className="border-secondary/40 bg-secondary/5">
          <AlertTriangle className="h-4 w-4 text-secondary" />
          <AlertTitle>Faltam {pendentes.length} seção(ões) para concluir</AlertTitle>
          <AlertDescription>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {pendentes.map((p) => {
                const idx = STEPS.findIndex((s) => s.key === p.key);
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setStep(idx)}
                    className="rounded-full border border-secondary/40 bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary/10"
                  >
                    {idx + 1}. {p.label}
                  </button>
                );
              })}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2">
            {STEPS.map((s, i) => {
              const done = (completos as any)?.[s.key];
              const isCurrent = i === step;
              const StepIcon = s.icon;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStep(i)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isCurrent
                      ? "border-secondary bg-secondary text-secondary-foreground"
                      : done
                      ? "border-accent/40 bg-accent/10 text-accent-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-secondary/50"
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                  <StepIcon className="h-3.5 w-3.5" />
                  {s.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Icon className="h-5 w-5" />
              Passo {step + 1} de {STEPS.length}: {current.label}
            </CardTitle>
            {stepDone ? (
              <Badge className="bg-accent text-accent-foreground"><CheckCircle2 className="mr-1 h-3 w-3" /> Concluído</Badge>
            ) : (
              <Badge variant="outline" className="border-secondary/50 text-secondary"><Circle className="mr-1 h-3 w-3" /> Pendente</Badge>
            )}
          </div>
          {!stepDone && (
            <CardDescription className="text-xs">
              Preencha e salve esta seção para marcá-la como concluída.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>{current.render()}</CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ChevronLeft className="mr-1 h-4 w-4" /> Anterior
        </Button>
        <p className="text-xs text-muted-foreground hidden sm:block">
          Salve cada seção e avance. Você poderá editar depois pela aba "Empresa".
        </p>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep(step + 1)} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
            Próximo <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        ) : (
          <Button
            onClick={onConcluir}
            disabled={!tudoCompleto}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {tudoCompleto ? (<><CheckCircle2 className="mr-1 h-4 w-4" /> Concluir e acessar o painel</>) : `Faltam ${STEPS.length - completosCount} seção(ões)`}
          </Button>
        )}
      </div>
    </div>
  );
}