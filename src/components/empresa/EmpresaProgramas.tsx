import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle2, Clock, FileText } from "lucide-react";
import { toast } from "sonner";

interface Props {
  empresaId: string;
}

const tipoLabel: Record<string, string> = {
  capacitacao: "Capacitação",
  incentivo_fiscal: "Incentivo Fiscal",
  edital: "Edital",
  outro: "Outro",
};

const statusInscricaoLabel: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  inscrito: { label: "Inscrito", variant: "secondary" },
  aprovado: { label: "Aprovado", variant: "default" },
  reprovado: { label: "Reprovado", variant: "destructive" },
  concluido: { label: "Concluído", variant: "outline" },
};

function fmtDate(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR");
}

export function EmpresaProgramas({ empresaId }: Props) {
  const qc = useQueryClient();

  const { data: programas, isLoading } = useQuery({
    queryKey: ["programas-abertos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programas")
        .select("*")
        .in("status", ["aberto"])
        .order("inscricoes_fim", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: inscricoes } = useQuery({
    queryKey: ["empresa-inscricoes", empresaId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inscricoes_programas")
        .select("*")
        .eq("empresa_id", empresaId);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!empresaId,
  });

  const inscrever = useMutation({
    mutationFn: async (programaId: string) => {
      const { error } = await supabase
        .from("inscricoes_programas")
        .insert({ empresa_id: empresaId, programa_id: programaId, status: "inscrito" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Inscrição realizada!");
      qc.invalidateQueries({ queryKey: ["empresa-inscricoes", empresaId] });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao inscrever"),
  });

  const inscritoIn = (programaId: string) =>
    inscricoes?.find((i) => i.programa_id === programaId);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Carregando programas...</p>;
  }

  const minhasInscricoes = inscricoes ?? [];
  const programasMap = new Map((programas ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-8">
      {/* Minhas inscrições */}
      {minhasInscricoes.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
            Minhas inscrições
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {minhasInscricoes.map((insc) => {
              const p = programasMap.get(insc.programa_id);
              const st = statusInscricaoLabel[insc.status ?? "inscrito"] ?? statusInscricaoLabel.inscrito;
              return (
                <Card key={insc.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{p?.nome ?? "Programa"}</CardTitle>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>
                    {p && <CardDescription>{tipoLabel[p.tipo] ?? p.tipo}</CardDescription>}
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Inscrita em {fmtDate(insc.criado_em)}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Programas abertos */}
      <section>
        <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          Programas abertos
        </h3>
        {(programas ?? []).length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
              Nenhum programa aberto no momento.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {programas!.map((p) => {
              const insc = inscritoIn(p.id);
              return (
                <Card key={p.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">{p.nome}</CardTitle>
                        <CardDescription>{tipoLabel[p.tipo] ?? p.tipo}</CardDescription>
                      </div>
                      <Badge>{p.status}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-3">
                    {p.descricao && (
                      <p className="text-sm text-foreground/80 line-clamp-3">{p.descricao}</p>
                    )}
                    {p.publico_alvo && (
                      <p className="text-xs text-muted-foreground">
                        <strong>Público-alvo:</strong> {p.publico_alvo}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Inscrições: {fmtDate(p.inscricoes_inicio)} → {fmtDate(p.inscricoes_fim)}
                      </span>
                      {p.vagas_total != null && (
                        <span>Vagas: {p.vagas_total}</span>
                      )}
                    </div>
                  </CardContent>
                  <div className="p-4 pt-0">
                    {insc ? (
                      <Button variant="secondary" className="w-full" disabled>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        {statusInscricaoLabel[insc.status ?? "inscrito"]?.label ?? "Inscrita"}
                      </Button>
                    ) : (
                      <Button
                        className="w-full"
                        onClick={() => inscrever.mutate(p.id)}
                        disabled={inscrever.isPending}
                      >
                        Inscrever-se
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}