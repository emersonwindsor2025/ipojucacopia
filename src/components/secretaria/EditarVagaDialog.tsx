import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CBOCombobox } from "@/components/CBOCombobox";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Vaga {
  id: string;
  empresa_id?: string | null;
  titulo?: string | null;
  descricao?: string | null;
  area?: string | null;
  nivel?: string | null;
  modalidade?: string | null;
  salario_faixa?: string | null;
  cbo_codigo?: string | null;
  cbo_titulo?: string | null;
  status?: string | null;
}

interface EmpresaOption {
  id: string;
  nome: string | null;
}

interface EditarVagaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vaga: Vaga | null;
  empresas: EmpresaOption[] | undefined;
}

export function EditarVagaDialog({ open, onOpenChange, vaga, empresas }: EditarVagaDialogProps) {
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [area, setArea] = useState("");
  const [nivel, setNivel] = useState("");
  const [modalidade, setModalidade] = useState("presencial");
  const [salarioFaixa, setSalarioFaixa] = useState("");
  const [empresaId, setEmpresaId] = useState("");
  const [cboCodigo, setCboCodigo] = useState("");
  const [cboTitulo, setCboTitulo] = useState("");
  const [status, setStatus] = useState("aberta");

  useEffect(() => {
    if (vaga) {
      setTitulo(vaga.titulo || "");
      setDescricao(vaga.descricao || "");
      setArea(vaga.area || "");
      setNivel(vaga.nivel || "");
      setModalidade(vaga.modalidade || "presencial");
      setSalarioFaixa(vaga.salario_faixa || "");
      setEmpresaId(vaga.empresa_id || "");
      setCboCodigo(vaga.cbo_codigo || "");
      setCboTitulo(vaga.cbo_titulo || "");
      setStatus(vaga.status || "aberta");
    }
  }, [vaga]);

  const atualizarVaga = useMutation({
    mutationFn: async () => {
      if (!vaga?.id) throw new Error("Vaga não selecionada");
      if (!empresaId) throw new Error("Selecione uma empresa");
      const { error } = await supabase.from("vagas").update({
        empresa_id: empresaId,
        titulo,
        descricao: descricao || null,
        area: area || null,
        nivel: nivel || null,
        modalidade,
        salario_faixa: salarioFaixa || null,
        cbo_codigo: cboCodigo || null,
        cbo_titulo: cboTitulo || null,
        status,
      }).eq("id", vaga.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Vaga atualizada!");
      queryClient.invalidateQueries({ queryKey: ["sec-vagas-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-vagas"] });
      onOpenChange(false);
    },
    onError: (err: any) => toast.error(err.message || "Erro ao atualizar vaga"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar vaga</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); atualizarVaga.mutate(); }} className="space-y-4">
          <div className="space-y-2">
            <Label>Empresa *</Label>
            <select
              required
              value={empresaId}
              onChange={(e) => setEmpresaId(e.target.value)}
              className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="" disabled>Selecione a empresa</option>
              {empresas?.filter((e) => e.id && e.nome).map((e) => (
                <option key={e.id} value={e.id}>{e.nome}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Título *</Label>
            <Input required value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Profissão (CBO) *</Label>
            <CBOCombobox
              codigo={cboCodigo}
              titulo={cboTitulo}
              onChange={(c, t) => { setCboCodigo(c); setCboTitulo(t); }}
            />
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Área</Label><Input value={area} onChange={(e) => setArea(e.target.value)} /></div>
            <div className="space-y-2"><Label>Nível</Label><Input value={nivel} onChange={(e) => setNivel(e.target.value)} placeholder="Júnior, Pleno..." /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Modalidade</Label>
              <Select value={modalidade} onValueChange={setModalidade}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent
                  onCloseAutoFocus={(e) => {
                    e.preventDefault();
                    setTimeout(() => { document.body.style.pointerEvents = ""; }, 0);
                  }}
                >
                  <SelectItem value="presencial">Presencial</SelectItem>
                  <SelectItem value="remoto">Remoto</SelectItem>
                  <SelectItem value="hibrido">Híbrido</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Faixa salarial</Label><Input value={salarioFaixa} onChange={(e) => setSalarioFaixa(e.target.value)} /></div>
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent
                onCloseAutoFocus={(e) => {
                  e.preventDefault();
                  setTimeout(() => { document.body.style.pointerEvents = ""; }, 0);
                }}
              >
                <SelectItem value="aberta">Aberta</SelectItem>
                <SelectItem value="fechada">Fechada</SelectItem>
                <SelectItem value="pausada">Pausada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full" disabled={atualizarVaga.isPending}>
            {atualizarVaga.isPending ? "Salvando..." : "Salvar alterações"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
