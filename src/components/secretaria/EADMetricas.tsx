import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, TrendingUp, Users, GraduationCap, Award, Clock } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from "recharts";
import { toast } from "sonner";

function toCSV(rows: any[], headers: { key: string; label: string }[]) {
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = headers.map((h) => esc(h.label)).join(";");
  const body = rows.map((r) => headers.map((h) => esc(r[h.key])).join(";")).join("\n");
  return `\ufeff${head}\n${body}`;
}

function download(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function EADMetricas() {
  const { data: cursos } = useQuery({
    queryKey: ["metricas-ead-cursos"],
    queryFn: async () =>
      (await supabase.from("ead_cursos").select("id, titulo, nivel, status, carga_horaria_min, area:areas_atuacao(nome)")).data ?? [],
  });

  const { data: matriculas } = useQuery({
    queryKey: ["metricas-ead-matriculas"],
    queryFn: async () =>
      (await supabase
        .from("ead_matriculas")
        .select("id, status, progresso_pct, nota_final, iniciado_em, concluido_em, curso_id, candidato:candidatos(nome_completo, email)")
        .order("iniciado_em", { ascending: false })).data ?? [],
  });

  const { data: certificados } = useQuery({
    queryKey: ["metricas-ead-certificados"],
    queryFn: async () => (await supabase.from("ead_certificados").select("id, emitido_em, matricula_id")).data ?? [],
  });

  const kpis = useMemo(() => {
    const total = matriculas?.length ?? 0;
    const concluidos = matriculas?.filter((m: any) => m.status === "concluido").length ?? 0;
    const emAndamento = matriculas?.filter((m: any) => m.status === "em_andamento").length ?? 0;
    const taxa = total ? Math.round((concluidos / total) * 100) : 0;
    const notas = (matriculas ?? []).filter((m: any) => m.nota_final != null).map((m: any) => Number(m.nota_final));
    const notaMedia = notas.length ? Math.round((notas.reduce((s, n) => s + n, 0) / notas.length) * 10) / 10 : 0;
    return { total, concluidos, emAndamento, taxa, notaMedia, certificados: certificados?.length ?? 0 };
  }, [matriculas, certificados]);

  const porCurso = useMemo(() => {
    if (!cursos || !matriculas) return [];
    return cursos.map((c: any) => {
      const mats = matriculas.filter((m: any) => m.curso_id === c.id);
      const conc = mats.filter((m: any) => m.status === "concluido");
      const notas = conc.filter((m: any) => m.nota_final != null).map((m: any) => Number(m.nota_final));
      const notaMedia = notas.length ? Math.round((notas.reduce((s, n) => s + n, 0) / notas.length) * 10) / 10 : 0;
      const progressoMedio = mats.length
        ? Math.round(mats.reduce((s: number, m: any) => s + Number(m.progresso_pct ?? 0), 0) / mats.length)
        : 0;
      return {
        id: c.id,
        titulo: c.titulo,
        area: c.area?.nome ?? "—",
        nivel: c.nivel,
        status: c.status,
        matriculas: mats.length,
        conclusoes: conc.length,
        taxaConclusao: mats.length ? Math.round((conc.length / mats.length) * 100) : 0,
        progressoMedio,
        notaMedia,
      };
    }).sort((a, b) => b.matriculas - a.matriculas);
  }, [cursos, matriculas]);

  const evolucao = useMemo(() => {
    if (!matriculas) return [];
    const map = new Map<string, { mes: string; matriculas: number; conclusoes: number }>();
    matriculas.forEach((m: any) => {
      const d = new Date(m.iniciado_em);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = map.get(k) ?? { mes: k, matriculas: 0, conclusoes: 0 };
      entry.matriculas += 1;
      map.set(k, entry);
    });
    matriculas.filter((m: any) => m.concluido_em).forEach((m: any) => {
      const d = new Date(m.concluido_em);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = map.get(k) ?? { mes: k, matriculas: 0, conclusoes: 0 };
      entry.conclusoes += 1;
      map.set(k, entry);
    });
    return Array.from(map.values()).sort((a, b) => a.mes.localeCompare(b.mes)).slice(-12);
  }, [matriculas]);

  const exportarCursosCSV = () => {
    const csv = toCSV(porCurso, [
      { key: "titulo", label: "Curso" },
      { key: "area", label: "Área" },
      { key: "nivel", label: "Nível" },
      { key: "status", label: "Status" },
      { key: "matriculas", label: "Matrículas" },
      { key: "conclusoes", label: "Conclusões" },
      { key: "taxaConclusao", label: "Taxa Conclusão (%)" },
      { key: "progressoMedio", label: "Progresso Médio (%)" },
      { key: "notaMedia", label: "Nota Média" },
    ]);
    download(`ead-cursos-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    toast.success("CSV exportado");
  };

  const exportarMatriculasCSV = () => {
    const rows = (matriculas ?? []).map((m: any) => ({
      aluno: m.candidato?.nome_completo ?? "",
      email: m.candidato?.email ?? "",
      curso: cursos?.find((c: any) => c.id === m.curso_id)?.titulo ?? "",
      status: m.status,
      progresso: Math.round(Number(m.progresso_pct ?? 0)),
      nota: m.nota_final ?? "",
      iniciado: m.iniciado_em ? new Date(m.iniciado_em).toLocaleDateString("pt-BR") : "",
      concluido: m.concluido_em ? new Date(m.concluido_em).toLocaleDateString("pt-BR") : "",
    }));
    const csv = toCSV(rows, [
      { key: "aluno", label: "Aluno" },
      { key: "email", label: "Email" },
      { key: "curso", label: "Curso" },
      { key: "status", label: "Status" },
      { key: "progresso", label: "Progresso (%)" },
      { key: "nota", label: "Nota Final" },
      { key: "iniciado", label: "Iniciado em" },
      { key: "concluido", label: "Concluído em" },
    ]);
    download(`ead-matriculas-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    toast.success("CSV exportado");
  };

  const exportarPDF = async () => {
    // Import dinâmico: jspdf (~350 kB) só é baixado quando o usuário exporta o PDF
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new jsPDF({ orientation: "landscape" });
    const hoje = new Date().toLocaleDateString("pt-BR");

    doc.setFontSize(16);
    doc.setTextColor(26, 82, 118);
    doc.text("Relatório EAD — Hub Ipojuca", 14, 16);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Emitido em ${hoje}`, 14, 22);

    // KPIs
    autoTable(doc, {
      startY: 28,
      head: [["Indicador", "Valor"]],
      body: [
        ["Total de matrículas", String(kpis.total)],
        ["Em andamento", String(kpis.emAndamento)],
        ["Conclusões", String(kpis.concluidos)],
        ["Taxa de conclusão", `${kpis.taxa}%`],
        ["Nota média", String(kpis.notaMedia)],
        ["Certificados emitidos", String(kpis.certificados)],
      ],
      theme: "grid",
      headStyles: { fillColor: [26, 82, 118] },
      styles: { fontSize: 9 },
    });

    // Cursos
    autoTable(doc, {
      head: [["Curso", "Área", "Nível", "Status", "Matr.", "Concl.", "Taxa %", "Prog. Méd.", "Nota Méd."]],
      body: porCurso.map((c) => [
        c.titulo, c.area, c.nivel, c.status,
        c.matriculas, c.conclusoes, `${c.taxaConclusao}%`, `${c.progressoMedio}%`, c.notaMedia || "-",
      ]),
      theme: "striped",
      headStyles: { fillColor: [230, 126, 34] },
      styles: { fontSize: 8 },
    });

    doc.save(`relatorio-ead-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("PDF exportado");
  };

  const KPI = ({ icon: Icon, label, value, suffix, color }: any) => (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-full bg-${color}/10 flex items-center justify-center`}>
          <Icon className={`h-5 w-5 text-${color}`} />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}{suffix}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-lg">Métricas e Desempenho</h3>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={exportarCursosCSV}>
            <Download className="h-3 w-3 mr-1" />CSV Cursos
          </Button>
          <Button variant="outline" size="sm" onClick={exportarMatriculasCSV}>
            <Download className="h-3 w-3 mr-1" />CSV Matrículas
          </Button>
          <Button size="sm" onClick={exportarPDF}>
            <FileText className="h-3 w-3 mr-1" />Relatório PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPI icon={Users} label="Matrículas" value={kpis.total} color="primary" />
        <KPI icon={Clock} label="Em andamento" value={kpis.emAndamento} color="accent" />
        <KPI icon={GraduationCap} label="Conclusões" value={kpis.concluidos} color="secondary" />
        <KPI icon={TrendingUp} label="Taxa conclusão" value={kpis.taxa} suffix="%" color="primary" />
        <KPI icon={Award} label="Certificados" value={kpis.certificados} color="accent" />
        <KPI icon={TrendingUp} label="Nota média" value={kpis.notaMedia} color="secondary" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Evolução mensal</CardTitle></CardHeader>
          <CardContent className="h-72">
            {evolucao.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolucao}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="matriculas" name="Matrículas" stroke="hsl(var(--primary))" strokeWidth={2} />
                  <Line type="monotone" dataKey="conclusoes" name="Conclusões" stroke="hsl(var(--accent))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-12">Sem dados</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Top cursos por matrículas</CardTitle></CardHeader>
          <CardContent className="h-72">
            {porCurso.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={porCurso.slice(0, 8)} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="titulo" tick={{ fontSize: 10 }} width={120} />
                  <Tooltip />
                  <Bar dataKey="matriculas" name="Matrículas" fill="hsl(var(--primary))" />
                  <Bar dataKey="conclusoes" name="Conclusões" fill="hsl(var(--accent))" />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-12">Sem dados</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Desempenho por curso</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b text-xs uppercase text-muted-foreground">
              <tr>
                <th className="text-left py-2 px-2">Curso</th>
                <th className="text-left py-2 px-2">Área</th>
                <th className="text-left py-2 px-2">Status</th>
                <th className="text-right py-2 px-2">Matrículas</th>
                <th className="text-right py-2 px-2">Conclusões</th>
                <th className="text-right py-2 px-2">Taxa</th>
                <th className="text-right py-2 px-2">Prog. Médio</th>
                <th className="text-right py-2 px-2">Nota</th>
              </tr>
            </thead>
            <tbody>
              {porCurso.map((c) => (
                <tr key={c.id} className="border-b hover:bg-muted/30">
                  <td className="py-2 px-2 font-medium">{c.titulo}</td>
                  <td className="py-2 px-2 text-muted-foreground">{c.area}</td>
                  <td className="py-2 px-2"><Badge variant="outline" className="text-xs">{c.status}</Badge></td>
                  <td className="py-2 px-2 text-right">{c.matriculas}</td>
                  <td className="py-2 px-2 text-right">{c.conclusoes}</td>
                  <td className="py-2 px-2 text-right font-semibold text-accent">{c.taxaConclusao}%</td>
                  <td className="py-2 px-2 text-right">{c.progressoMedio}%</td>
                  <td className="py-2 px-2 text-right">{c.notaMedia || "-"}</td>
                </tr>
              ))}
              {!porCurso.length && (
                <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">Sem cursos cadastrados</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}