import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Send, Plus, Users, Building2, Target, MessageCircle, Mail, Copy, ExternalLink, Eye } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const TEMPLATES = [
  { id: "vaga_aberta", titulo: "Nova vaga aberta", canal: "whatsapp", msg: "Olá {nome}! Temos uma nova vaga compatível com seu perfil no Hub Conecta Ipojuca. Acesse e candidate-se: https://hubipojuca.lovable.app" },
  { id: "convocacao", titulo: "Convocação para entrevista", canal: "whatsapp", msg: "Olá {nome}, você foi pré-selecionado(a)! Acesse o app para confirmar sua entrevista." },
  { id: "curso", titulo: "Convite para curso", canal: "whatsapp", msg: "Olá {nome}! Está aberta a inscrição para o curso de qualificação. Vagas limitadas, garanta a sua." },
  { id: "programa_empresa", titulo: "Novo programa para empresas", canal: "email", msg: "Prezada empresa,\n\nUm novo programa de incentivo foi aberto. Inscreva-se em https://hubipojuca.lovable.app/empresa.\n\nSecretaria de Desenvolvimento Econômico." },
  { id: "lead_followup", titulo: "Follow-up de investimento", canal: "email", msg: "Olá {nome}, gostaríamos de retomar a conversa sobre o investimento em Ipojuca. Quando podemos agendar uma reunião?" },
];

type Campanha = {
  id: string; titulo: string; canal: string; publico: string; mensagem: string;
  assunto: string | null; status: string; total_destinatarios: number; total_enviados: number;
  criado_em: string; filtros: any;
};

export function MotorComunicacao() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [form, setForm] = useState({
    titulo: "", canal: "whatsapp", publico: "candidatos",
    assunto: "", mensagem: "",
    filtroStatus: "ativo", filtroSetor: "", filtroPorte: "",
  });

  const { data: campanhas } = useQuery({
    queryKey: ["campanhas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("campanhas_comunicacao").select("*").order("criado_em", { ascending: false });
      if (error) throw error;
      return data as Campanha[];
    },
  });

  const { data: destinatarios } = useQuery({
    queryKey: ["dest", previewId],
    enabled: !!previewId,
    queryFn: async () => {
      const { data, error } = await supabase.from("campanha_destinatarios").select("*").eq("campanha_id", previewId).limit(500);
      if (error) throw error;
      return data;
    },
  });

  async function buscarAudiencia() {
    if (form.publico === "candidatos") {
      const q = supabase.from("candidatos").select("id,nome_completo,como_chamar,telefone,email").eq("status", form.filtroStatus || "ativo").limit(2000);
      const { data } = await q;
      return (data ?? []).map((c) => ({
        nome: c.como_chamar || c.nome_completo,
        contato: form.canal === "whatsapp" ? (c.telefone ?? "") : (c.email ?? ""),
        ref_id: c.id, ref_tipo: "candidato",
      })).filter((d) => d.contato);
    }
    if (form.publico === "empresas") {
      const { data: emps } = await supabase.from("empresas").select("id,nome,setor,porte").limit(2000);
      const filtered = (emps ?? []).filter((e) =>
        (!form.filtroSetor || (e.setor ?? "").toLowerCase().includes(form.filtroSetor.toLowerCase())) &&
        (!form.filtroPorte || (e.porte ?? "").toLowerCase() === form.filtroPorte.toLowerCase())
      );
      const ids = filtered.map((e) => e.id);
      if (!ids.length) return [];
      const { data: resps } = await supabase.from("empresa_responsavel").select("empresa_id,nome,telefone,email").in("empresa_id", ids);
      return (resps ?? []).map((r) => ({
        nome: r.nome, contato: form.canal === "whatsapp" ? (r.telefone ?? "") : (r.email ?? ""),
        ref_id: r.empresa_id, ref_tipo: "empresa",
      })).filter((d) => d.contato);
    }
    const { data } = await supabase.from("leads_investimento").select("id,contato_nome,contato_telefone,contato_email,status");
    return (data ?? []).filter((l) => !form.filtroStatus || l.status === form.filtroStatus).map((l) => ({
      nome: l.contato_nome, contato: form.canal === "whatsapp" ? (l.contato_telefone ?? "") : (l.contato_email ?? ""),
      ref_id: l.id, ref_tipo: "lead",
    })).filter((d) => d.contato);
  }

  const criar = useMutation({
    mutationFn: async () => {
      if (!form.titulo || !form.mensagem) throw new Error("Preencha título e mensagem");
      const audiencia = await buscarAudiencia();
      const { data: { user } } = await supabase.auth.getUser();
      const { data: camp, error } = await supabase.from("campanhas_comunicacao").insert({
        titulo: form.titulo, canal: form.canal, publico: form.publico,
        assunto: form.assunto || null, mensagem: form.mensagem,
        filtros: { status: form.filtroStatus, setor: form.filtroSetor, porte: form.filtroPorte },
        total_destinatarios: audiencia.length, status: "pronta", criado_por: user?.id,
      }).select().single();
      if (error) throw error;
      if (audiencia.length) {
        const rows = audiencia.map((d) => ({ ...d, campanha_id: camp.id }));
        const chunks = []; for (let i = 0; i < rows.length; i += 500) chunks.push(rows.slice(i, i + 500));
        for (const c of chunks) await supabase.from("campanha_destinatarios").insert(c);
      }
      return camp;
    },
    onSuccess: () => {
      toast.success("Campanha criada com audiência segmentada");
      qc.invalidateQueries({ queryKey: ["campanhas"] });
      setOpen(false);
      setForm({ titulo: "", canal: "whatsapp", publico: "candidatos", assunto: "", mensagem: "", filtroStatus: "ativo", filtroSetor: "", filtroPorte: "" });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const marcarEnviada = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campanhas_comunicacao").update({ status: "enviada", enviada_em: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Campanha marcada como enviada"); qc.invalidateQueries({ queryKey: ["campanhas"] }); },
  });

  function abrirWhats(c: { nome: string | null; contato: string }, mensagem: string) {
    const tel = c.contato.replace(/\D/g, "");
    const txt = encodeURIComponent(mensagem.split("{nome}").join(c.nome ?? ""));
    window.open(`https://wa.me/${tel.length <= 11 ? "55" + tel : tel}?text=${txt}`, "_blank");
  }

  function abrirEmail(c: { nome: string | null; contato: string }, assunto: string | null, mensagem: string) {
    const body = encodeURIComponent(mensagem.split("{nome}").join(c.nome ?? ""));
    window.open(`mailto:${c.contato}?subject=${encodeURIComponent(assunto ?? "")}&body=${body}`, "_blank");
  }

  const campanhaPreview = campanhas?.find((c) => c.id === previewId);

  return (
    <div className="p-6 space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base flex items-center gap-2"><Send className="h-4 w-4 text-primary" /> Motor de Comunicação</CardTitle>
            <CardDescription>Crie campanhas segmentadas por público com WhatsApp ou e-mail.</CardDescription>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> Nova campanha</Button></DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>Nova campanha</DialogTitle></DialogHeader>
              <Tabs defaultValue="config">
                <TabsList><TabsTrigger value="config">Configuração</TabsTrigger><TabsTrigger value="templates">Templates</TabsTrigger></TabsList>
                <TabsContent value="config" className="space-y-3 pt-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Título</Label><Input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} /></div>
                    <div>
                      <Label>Canal</Label>
                      <Select value={form.canal} onValueChange={(v) => setForm({ ...form, canal: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="whatsapp">WhatsApp</SelectItem>
                          <SelectItem value="email">E-mail</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Público</Label>
                      <Select value={form.publico} onValueChange={(v) => setForm({ ...form, publico: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="candidatos">Candidatos</SelectItem>
                          <SelectItem value="empresas">Empresas</SelectItem>
                          <SelectItem value="leads">Leads de Investimento</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {form.publico === "candidatos" && (
                      <div>
                        <Label>Status</Label>
                        <Select value={form.filtroStatus} onValueChange={(v) => setForm({ ...form, filtroStatus: v })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativo">Ativos</SelectItem>
                            <SelectItem value="inativo">Inativos</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {form.publico === "empresas" && (<>
                      <div><Label>Setor (contém)</Label><Input value={form.filtroSetor} onChange={(e) => setForm({ ...form, filtroSetor: e.target.value })} /></div>
                      <div><Label>Porte</Label><Input value={form.filtroPorte} onChange={(e) => setForm({ ...form, filtroPorte: e.target.value })} placeholder="ME, EPP, Média..." /></div>
                    </>)}
                    {form.publico === "leads" && (
                      <div><Label>Status do lead</Label><Input value={form.filtroStatus} onChange={(e) => setForm({ ...form, filtroStatus: e.target.value })} placeholder="novo, contato, proposta..." /></div>
                    )}
                  </div>
                  {form.canal === "email" && (<div><Label>Assunto</Label><Input value={form.assunto} onChange={(e) => setForm({ ...form, assunto: e.target.value })} /></div>)}
                  <div>
                    <Label>Mensagem <span className="text-xs text-muted-foreground">(use {"{nome}"} para personalizar)</span></Label>
                    <Textarea rows={6} value={form.mensagem} onChange={(e) => setForm({ ...form, mensagem: e.target.value })} />
                  </div>
                </TabsContent>
                <TabsContent value="templates" className="pt-3 space-y-2">
                  {TEMPLATES.map((t) => (
                    <button key={t.id} onClick={() => setForm({ ...form, titulo: t.titulo, canal: t.canal, mensagem: t.msg })} className="w-full text-left p-3 rounded-md border hover:bg-muted/50">
                      <div className="flex items-center justify-between"><span className="font-medium text-sm">{t.titulo}</span><Badge variant="outline">{t.canal}</Badge></div>
                      <div className="text-xs text-muted-foreground line-clamp-2 mt-1">{t.msg}</div>
                    </button>
                  ))}
                </TabsContent>
              </Tabs>
              <DialogFooter>
                <Button onClick={() => criar.mutate()} disabled={criar.isPending}>{criar.isPending ? "Criando..." : "Gerar audiência e salvar"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="space-y-2">
          {!campanhas?.length && <p className="text-sm text-muted-foreground">Nenhuma campanha ainda. Crie a primeira para segmentar e disparar.</p>}
          {campanhas?.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-3 rounded-md border bg-muted/20">
              <div className="flex items-center gap-3 min-w-0">
                {c.canal === "whatsapp" ? <MessageCircle className="h-4 w-4 text-emerald-600 shrink-0" /> : <Mail className="h-4 w-4 text-blue-600 shrink-0" />}
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{c.titulo}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                    <span>{c.publico === "candidatos" ? <Users className="h-3 w-3 inline" /> : c.publico === "empresas" ? <Building2 className="h-3 w-3 inline" /> : <Target className="h-3 w-3 inline" />} {c.publico}</span>
                    <span>• {c.total_destinatarios} dest.</span>
                    <span>• {format(new Date(c.criado_em), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={c.status === "enviada" ? "secondary" : "default"}>{c.status}</Badge>
                <Button variant="outline" size="sm" onClick={() => setPreviewId(c.id)}><Eye className="h-3 w-3 mr-1" /> Disparar</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={!!previewId} onOpenChange={(v) => !v && setPreviewId(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{campanhaPreview?.titulo}</DialogTitle></DialogHeader>
          {campanhaPreview && (
            <div className="space-y-3">
              <div className="p-3 rounded-md border bg-muted/30 text-sm whitespace-pre-wrap">
                {campanhaPreview.assunto && <div className="font-semibold mb-1">Assunto: {campanhaPreview.assunto}</div>}
                {campanhaPreview.mensagem}
              </div>
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">{destinatarios?.length ?? 0} destinatários carregados</div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(campanhaPreview.mensagem); toast.success("Mensagem copiada"); }}>
                    <Copy className="h-3 w-3 mr-1" /> Copiar texto
                  </Button>
                  {campanhaPreview.status !== "enviada" && (
                    <Button size="sm" onClick={() => marcarEnviada.mutate(campanhaPreview.id)}>Marcar como enviada</Button>
                  )}
                </div>
              </div>
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {destinatarios?.map((d: any) => (
                  <div key={d.id} className="flex items-center justify-between p-2 rounded border text-sm">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{d.nome || "(sem nome)"}</div>
                      <div className="text-xs text-muted-foreground">{d.contato}</div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => campanhaPreview.canal === "whatsapp" ? abrirWhats(d, campanhaPreview.mensagem) : abrirEmail(d, campanhaPreview.assunto, campanhaPreview.mensagem)}>
                      <ExternalLink className="h-3 w-3 mr-1" /> Abrir
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}