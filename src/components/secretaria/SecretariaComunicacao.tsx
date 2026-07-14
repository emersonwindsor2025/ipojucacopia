import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Send, MessageSquare } from "lucide-react";
import { toast } from "sonner";

const TEMPLATES: Record<string, { titulo: string; conteudo: string }> = {
  entrevista: {
    titulo: "Convite para entrevista",
    conteudo: "Olá, [NOME]! Gostaríamos de convidar você para uma entrevista para a vaga de [VAGA]. Entre em contato para agendar o melhor horário. Equipe HubConecta — Prefeitura de Ipojuca.",
  },
  feedback: {
    titulo: "Feedback positivo",
    conteudo: "Olá, [NOME]! Temos boas notícias sobre sua candidatura. Seu perfil foi encaminhado para a empresa. Fique atento(a) ao seu [CANAL] para mais informações. Equipe HubConecta.",
  },
  orientacao: {
    titulo: "Orientação de desenvolvimento",
    conteudo: "Olá, [NOME]! Identificamos oportunidades de qualificação na sua área de interesse. Acesse o HubConecta para ver cursos disponíveis e trilhas de desenvolvimento. Equipe HubConecta.",
  },
};

export function SecretariaComunicacao() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedCandidato, setSelectedCandidato] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [template, setTemplate] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [canal, setCanal] = useState("whatsapp");

  const { data: candidatos } = useQuery({
    queryKey: ["sec-candidatos-com"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidatos")
        .select("*")
        .eq("status", "ativo")
        .order("nome_completo");
      if (error) throw error;
      return data;
    },
  });

  const enviarMensagem = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("notificacoes").insert({
        user_id: selectedCandidato.user_id,
        tipo: canal,
        conteudo: mensagem,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Mensagem registrada!");
      setDialogOpen(false);
      setMensagem("");
      setTemplate("");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const filtered = candidatos?.filter((c) =>
    !search || c.nome_completo.toLowerCase().includes(search.toLowerCase())
  );

  const applyTemplate = (key: string) => {
    setTemplate(key);
    if (TEMPLATES[key]) {
      let text = TEMPLATES[key].conteudo;
      text = text.replace("[NOME]", selectedCandidato?.como_chamar || selectedCandidato?.nome_completo || "");
      text = text.replace("[CANAL]", selectedCandidato?.canal_preferido || "canal");
      setMensagem(text);
      setCanal(selectedCandidato?.canal_preferido || "whatsapp");
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-bold">Comunicação</h2>
        <p className="text-sm text-muted-foreground">Envie mensagens e registre comunicações</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar candidato..."
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        {filtered?.map((c) => (
          <Card key={c.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">{c.nome_completo}</p>
                <p className="text-sm text-muted-foreground">
                  {c.email} · {c.telefone} · Canal: {c.canal_preferido}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedCandidato(c);
                  setDialogOpen(true);
                  setMensagem("");
                  setTemplate("");
                }}
              >
                <Send className="mr-1 h-4 w-4" /> Enviar mensagem
              </Button>
            </CardContent>
          </Card>
        ))}
        {!filtered?.length && (
          <div className="text-center py-12 text-muted-foreground">
            <MessageSquare className="mx-auto mb-3 h-12 w-12 opacity-30" />
            <p>Nenhum candidato encontrado</p>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Enviar mensagem para {selectedCandidato?.como_chamar || selectedCandidato?.nome_completo}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Template</Label>
              <Select value={template} onValueChange={applyTemplate}>
                <SelectTrigger><SelectValue placeholder="Escolha um template ou escreva" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="entrevista">Convite para entrevista</SelectItem>
                  <SelectItem value="feedback">Feedback positivo</SelectItem>
                  <SelectItem value="orientacao">Orientação de desenvolvimento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Canal</Label>
              <Select value={canal} onValueChange={setCanal}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Mensagem</Label>
              <Textarea
                rows={5}
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                placeholder="Digite a mensagem..."
              />
            </div>
            <Button
              className="w-full"
              onClick={() => enviarMensagem.mutate()}
              disabled={!mensagem || enviarMensagem.isPending}
            >
              {enviarMensagem.isPending ? "Enviando..." : "Registrar e enviar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
