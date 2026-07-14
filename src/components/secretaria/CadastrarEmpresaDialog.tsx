import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2 } from "lucide-react";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated?: (empresaId: string) => void;
}

export function CadastrarEmpresaDialog({ open, onOpenChange, onCreated }: Props) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [setor, setSetor] = useState("");
  const [porte, setPorte] = useState("");
  const [descricao, setDescricao] = useState("");
  const [respNome, setRespNome] = useState("");
  const [respEmail, setRespEmail] = useState("");
  const [respTelefone, setRespTelefone] = useState("");
  const [respCargo, setRespCargo] = useState("");
  const [endereco, setEndereco] = useState("");
  const [bairro, setBairro] = useState("");
  const [distrito, setDistrito] = useState("");
  const [cep, setCep] = useState("");

  const { data: portes } = useQuery({
    queryKey: ["lookup-portes"],
    queryFn: async () => (await supabase.from("portes").select("*")).data ?? [],
  });
  const { data: distritosLookup } = useQuery({
    queryKey: ["lookup-distritos"],
    queryFn: async () => (await supabase.from("distritos").select("*")).data ?? [],
  });

  const reset = () => {
    setNome(""); setCnpj(""); setSetor(""); setPorte(""); setDescricao("");
    setRespNome(""); setRespEmail(""); setRespTelefone(""); setRespCargo("");
    setEndereco(""); setBairro(""); setDistrito(""); setCep("");
  };

  const criar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("cadastrar-empresa-secretaria", {
        body: {
          nome, cnpj, setor, porte, descricao,
          resp_nome: respNome, resp_email: respEmail, resp_telefone: respTelefone, resp_cargo: respCargo,
          endereco, bairro, distrito, cep,
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as { empresa_id: string };
    },
    onSuccess: (data) => {
      toast.success("Empresa cadastrada!");
      queryClient.invalidateQueries({ queryKey: ["sec-empresas"] });
      queryClient.invalidateQueries({ queryKey: ["sec-empresas-list"] });
      onCreated?.(data.empresa_id);
      reset();
      onOpenChange(false);
    },
    onError: (err: any) => toast.error(err.message || "Erro ao cadastrar empresa"),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" /> Cadastrar empresa
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => { e.preventDefault(); if (!nome.trim()) { toast.error("Informe o nome"); return; } criar.mutate(); }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label>Nome da empresa *</Label>
            <Input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Razão social ou nome fantasia" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>CNPJ</Label><Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0000-00" /></div>
            <div className="space-y-2"><Label>Setor</Label><Input value={setor} onChange={(e) => setSetor(e.target.value)} placeholder="Ex: Turismo, Indústria" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Porte</Label>
              <Select value={porte} onValueChange={setPorte}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {(portes ?? []).map((p: any) => (<SelectItem key={p.codigo} value={p.codigo}>{p.nome}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Distrito</Label>
              <Select value={distrito} onValueChange={setDistrito}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {(distritosLookup ?? []).map((d: any) => (<SelectItem key={d.nome} value={d.nome}>{d.nome}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2"><Label>Descrição</Label><Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={2} /></div>

          <div className="pt-2 border-t">
            <h4 className="text-sm font-semibold mb-3">Contato responsável</h4>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Nome</Label><Input value={respNome} onChange={(e) => setRespNome(e.target.value)} /></div>
              <div className="space-y-2"><Label>Cargo</Label><Input value={respCargo} onChange={(e) => setRespCargo(e.target.value)} /></div>
              <div className="space-y-2"><Label>E-mail</Label><Input type="email" value={respEmail} onChange={(e) => setRespEmail(e.target.value)} /></div>
              <div className="space-y-2"><Label>Telefone</Label><Input value={respTelefone} onChange={(e) => setRespTelefone(e.target.value)} placeholder="(81) 99999-0000" /></div>
            </div>
          </div>

          <div className="pt-2 border-t">
            <h4 className="text-sm font-semibold mb-3">Localização</h4>
            <div className="space-y-2"><Label>Endereço</Label><Input value={endereco} onChange={(e) => setEndereco(e.target.value)} /></div>
            <div className="grid gap-4 sm:grid-cols-2 mt-3">
              <div className="space-y-2"><Label>Bairro</Label><Input value={bairro} onChange={(e) => setBairro(e.target.value)} /></div>
              <div className="space-y-2"><Label>CEP</Label><Input value={cep} onChange={(e) => setCep(e.target.value)} placeholder="00000-000" /></div>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={criar.isPending}>
            {criar.isPending ? "Cadastrando..." : "Cadastrar empresa"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}