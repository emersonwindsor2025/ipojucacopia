import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { Building2 } from "lucide-react";

export default function CadastroEmpresa() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [setor, setSetor] = useState("");
  const [porte, setPorte] = useState("");
  const [descricao, setDescricao] = useState("");
  const [respNome, setRespNome] = useState("");
  const [respCargo, setRespCargo] = useState("");
  const [respTelefone, setRespTelefone] = useState("");
  const [endereco, setEndereco] = useState("");
  const [bairro, setBairro] = useState("");
  const [distrito, setDistrito] = useState("");
  const [cep, setCep] = useState("");

  const { data: portes } = useQuery({
    queryKey: ["lookup-portes-pub"],
    queryFn: async () => (await supabase.from("portes").select("*")).data ?? [],
  });
  const { data: distritosLookup } = useQuery({
    queryKey: ["lookup-distritos-pub"],
    queryFn: async () => (await supabase.from("distritos").select("*")).data ?? [],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("Senha deve ter ao menos 6 caracteres"); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("auto-cadastro-empresa", {
        body: {
          email, password, nome, cnpj, setor, porte, descricao,
          resp_nome: respNome, resp_cargo: respCargo, resp_telefone: respTelefone,
          endereco, bairro, distrito, cep,
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      // Login automático
      const { error: se } = await supabase.auth.signInWithPassword({ email, password });
      if (se) {
        toast.success("Empresa cadastrada! Faça login para continuar.");
        navigate("/login");
        return;
      }
      toast.success("Bem-vindo(a) à HubConecta!");
      navigate("/empresa");
    } catch (err: any) {
      toast.error(err.message || "Erro ao cadastrar empresa");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex flex-1 items-start justify-center px-4 py-8">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/10">
              <Building2 className="h-6 w-6 text-secondary" />
            </div>
            <CardTitle className="text-2xl mt-3">Cadastre sua empresa</CardTitle>
            <CardDescription>
              Encontre profissionais qualificados de Ipojuca e da região do Complexo de Suape
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold mb-3">Acesso</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>E-mail *</Label>
                    <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="empresa@email.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>Senha * (mín. 6)</Label>
                    <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t">
                <h3 className="text-sm font-semibold mb-3">Dados da empresa</h3>
                <div className="space-y-2">
                  <Label>Nome / Razão social *</Label>
                  <Input required value={nome} onChange={(e) => setNome(e.target.value)} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2 mt-3">
                  <div className="space-y-2"><Label>CNPJ</Label><Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0000-00" /></div>
                  <div className="space-y-2"><Label>Setor</Label><Input value={setor} onChange={(e) => setSetor(e.target.value)} placeholder="Ex: Turismo, Indústria" /></div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 mt-3">
                  <div className="space-y-2">
                    <Label>Porte</Label>
                    <select
                      value={porte}
                      onChange={(e) => setPorte(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    >
                      <option value="">Selecione</option>
                      {(portes ?? []).map((p: any) => (
                        <option key={p.codigo} value={p.codigo}>{p.nome}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Distrito</Label>
                    <select
                      value={distrito}
                      onChange={(e) => setDistrito(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    >
                      <option value="">Selecione</option>
                      {(distritosLookup ?? []).map((d: any) => (
                        <option key={d.nome} value={d.nome}>{d.nome}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-2 mt-3">
                  <Label>Descrição</Label>
                  <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={2} placeholder="Conte brevemente o que a empresa faz" />
                </div>
              </div>

              <div className="pt-3 border-t">
                <h3 className="text-sm font-semibold mb-3">Responsável pelo contato</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label>Nome</Label><Input value={respNome} onChange={(e) => setRespNome(e.target.value)} /></div>
                  <div className="space-y-2"><Label>Cargo</Label><Input value={respCargo} onChange={(e) => setRespCargo(e.target.value)} /></div>
                  <div className="space-y-2 sm:col-span-2"><Label>Telefone / WhatsApp</Label><Input value={respTelefone} onChange={(e) => setRespTelefone(e.target.value)} placeholder="(81) 99999-0000" /></div>
                </div>
              </div>

              <div className="pt-3 border-t">
                <h3 className="text-sm font-semibold mb-3">Localização</h3>
                <div className="space-y-2"><Label>Endereço</Label><Input value={endereco} onChange={(e) => setEndereco(e.target.value)} /></div>
                <div className="grid gap-4 sm:grid-cols-2 mt-3">
                  <div className="space-y-2"><Label>Bairro</Label><Input value={bairro} onChange={(e) => setBairro(e.target.value)} /></div>
                  <div className="space-y-2"><Label>CEP</Label><Input value={cep} onChange={(e) => setCep(e.target.value)} placeholder="00000-000" /></div>
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90">
                {loading ? "Cadastrando..." : "Cadastrar empresa"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Já tem conta?{" "}
                <Link to="/login" className="text-secondary hover:underline font-medium">Entrar</Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}