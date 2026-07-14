import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Pencil } from "lucide-react";

interface EditarEmpresaFormProps {
  empresa: {
    id: string;
    nome: string;
    cnpj: string | null;
    setor: string | null;
    porte: string | null;
    descricao: string | null;
    natureza_juridica: string | null;
    regime_tributario: string | null;
  };
}

export function EditarEmpresaForm({ empresa }: EditarEmpresaFormProps) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    nome: empresa.nome || "",
    cnpj: empresa.cnpj || "",
    setor: empresa.setor || "",
    porte: empresa.porte || "",
    descricao: empresa.descricao || "",
    natureza_juridica: empresa.natureza_juridica || "",
    regime_tributario: empresa.regime_tributario || "",
  });

  useEffect(() => {
    setForm({
      nome: empresa.nome || "",
      cnpj: empresa.cnpj || "",
      setor: empresa.setor || "",
      porte: empresa.porte || "",
      descricao: empresa.descricao || "",
      natureza_juridica: empresa.natureza_juridica || "",
      regime_tributario: empresa.regime_tributario || "",
    });
  }, [empresa]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("empresas")
        .update({
          nome: form.nome,
          cnpj: form.cnpj || null,
          setor: form.setor || null,
          porte: form.porte || null,
          descricao: form.descricao || null,
          natureza_juridica: form.natureza_juridica || null,
          regime_tributario: form.regime_tributario || null,
        })
        .eq("id", empresa.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dados atualizados com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["minha-empresa"] });
      setEditing(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (!editing) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{empresa.nome}</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil className="mr-1 h-4 w-4" /> Editar
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">CNPJ</p>
              <p className="text-sm">{empresa.cnpj || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Setor</p>
              <p className="text-sm">{empresa.setor || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Porte</p>
              <p className="text-sm">{empresa.porte || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Natureza Jurídica</p>
              <p className="text-sm">{empresa.natureza_juridica || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Regime Tributário</p>
              <p className="text-sm">{empresa.regime_tributario || "—"}</p>
            </div>
          </div>
          {empresa.descricao && (
            <div className="mt-4">
              <p className="text-xs text-muted-foreground">Descrição</p>
              <p className="text-sm">{empresa.descricao}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editar dados da empresa</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome da empresa *</Label>
              <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>CNPJ</Label>
              <Input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} placeholder="00.000.000/0000-00" />
            </div>
            <div className="space-y-2">
              <Label>Setor</Label>
              <Input value={form.setor} onChange={(e) => setForm({ ...form, setor: e.target.value })} placeholder="Ex: Indústria, Comércio..." />
            </div>
            <div className="space-y-2">
              <Label>Porte</Label>
              <Select value={form.porte} onValueChange={(v) => setForm({ ...form, porte: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEI">MEI</SelectItem>
                  <SelectItem value="ME">ME</SelectItem>
                  <SelectItem value="EPP">EPP</SelectItem>
                  <SelectItem value="Médio">Médio</SelectItem>
                  <SelectItem value="Grande">Grande</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Natureza Jurídica</Label>
              <Input value={form.natureza_juridica} onChange={(e) => setForm({ ...form, natureza_juridica: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Regime Tributário</Label>
              <Input value={form.regime_tributario} onChange={(e) => setForm({ ...form, regime_tributario: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} rows={3} placeholder="Descreva a empresa..." />
          </div>
          <div className="flex gap-2">
            <Button onClick={() => updateMutation.mutate()} disabled={!form.nome || updateMutation.isPending}>
              {updateMutation.isPending ? "Salvando..." : "Salvar alterações"}
            </Button>
            <Button variant="outline" onClick={() => setEditing(false)}>Cancelar</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
