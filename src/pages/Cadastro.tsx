import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateBRInput } from "@/components/ui/date-br-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { Check, User, GraduationCap, Briefcase, Target, AlertTriangle, Info, X } from "lucide-react";
import { CBOsMultiSelect } from "@/components/CBOsMultiSelect";
import { syncCandidatoCbos, type CandidatoCbo } from "@/lib/candidatoCbos";

const STEPS = [
  { label: "Quem sou eu", icon: User },
  { label: "Minha formação", icon: GraduationCap },
  { label: "Minha situação", icon: Briefcase },
  { label: "Meus planos", icon: Target },
];

export default function Cadastro() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);

  // Fetch areas from DB
  const { data: areasDB } = useQuery({
    queryKey: ["areas-atuacao"],
    queryFn: async () => {
      const { data, error } = await supabase.from("areas_atuacao").select("id, nome, setor").order("nome");
      if (error) throw error;
      return data;
    },
  });

  // Group areas by setor
  const areasBySetor = (areasDB || []).reduce<Record<string, typeof areasDB>>((acc, a) => {
    if (!acc[a.setor]) acc[a.setor] = [];
    acc[a.setor]!.push(a);
    return acc;
  }, {});

  // Auth
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Anti-duplicate
  const [emailStatus, setEmailStatus] = useState<null | "inactive" | "active">(null);
  const [emailChecking, setEmailChecking] = useState(false);

  const checkEmail = async (value: string) => {
    if (!value || !value.includes("@")) { setEmailStatus(null); return; }
    setEmailChecking(true);
    const { data } = await supabase.rpc("check_candidato_email", { p_email: value });
    if (data && (data as any).exists) {
      setEmailStatus((data as any).conta_ativa ? "active" : "inactive");
    } else {
      setEmailStatus(null);
    }
    setEmailChecking(false);
  };

  // Step 1 — Quem sou eu
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [comoChamar, setComoChamar] = useState("");
  const [sexo, setSexo] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [telefoneSecundario, setTelefoneSecundario] = useState("");
  const [endereco, setEndereco] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");
  const [cep, setCep] = useState("");

  // Step 2 — Minha formação
  const [escolaridade, setEscolaridade] = useState("");
  const [cursosTecnicos, setCursosTecnicos] = useState("");
  const [matriculado, setMatriculado] = useState(false);
  const [idioma, setIdioma] = useState("");

  // Step 3 — Minha situação
  const [situacaoAtual, setSituacaoAtual] = useState("");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [cboCodigo, setCboCodigo] = useState("");
  const [cboTitulo, setCboTitulo] = useState("");
  const [cbos, setCbos] = useState<CandidatoCbo[]>([]);
  const [cnh, setCnh] = useState("");
  const [isPcd, setIsPcd] = useState(false);
  const [temMei, setTemMei] = useState(false);
  const [querEmpreender, setQuerEmpreender] = useState(false);

  // Step 4 — Meus planos
  const [interesseCurso, setInteresseCurso] = useState(false);
  const [horarioPreferido, setHorarioPreferido] = useState("");
  const [canalPreferido, setCanalPreferido] = useState("whatsapp");

  const canNext = () => {
    if (step === 0) return nomeCompleto && email && password && password.length >= 6;
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });

    if (authError) {
      toast.error("Erro no cadastro", { description: authError.message });
      setLoading(false);
      return;
    }

    if (authData.user) {
      const { data: candidatoData, error: profileError } = await supabase.from("candidatos").insert({
        user_id: authData.user.id,
        nome_completo: nomeCompleto,
        como_chamar: comoChamar || null,
        sexo: sexo || null,
        data_nascimento: dataNascimento || null,
        telefone: telefone || null,
        telefone_secundario: telefoneSecundario || null,
        email,
        endereco: endereco || null,
        numero: numero || null,
        complemento: complemento || null,
        bairro: bairro || null,
        cidade: cidade || null,
        estado: estado ? estado.toUpperCase() : null,
        cep: cep ? cep.replace(/\D/g, "").slice(0, 8) : null,
        escolaridade: escolaridade || null,
        cursos_tecnicos: cursosTecnicos || null,
        matriculado,
        idioma: idioma || null,
        situacao_atual: situacaoAtual || null,
        area_atuacao_desejada: selectedAreas.length > 0
          ? areasDB?.filter((a) => selectedAreas.includes(a.id)).map((a) => a.nome).join(", ") || null
          : null,
        cbo_codigo: (cbos[0]?.codigo) || cboCodigo || null,
        cbo_titulo: (cbos[0]?.titulo) || cboTitulo || null,
        cnh: cnh || null,
        is_pcd: isPcd,
        tem_mei: temMei,
        quer_empreender: querEmpreender,
        interesse_curso: interesseCurso,
        horario_preferido: horarioPreferido || null,
        canal_preferido: canalPreferido,
      }).select("id").single();

      if (profileError) {
        toast.error("Erro ao salvar perfil", { description: profileError.message });
        setLoading(false);
        return;
      }

      // Save selected areas to candidato_areas
      if (candidatoData && selectedAreas.length > 0) {
        await supabase.from("candidato_areas").insert(
          selectedAreas.map((areaId) => ({
            candidato_id: candidatoData.id,
            area_id: areaId,
          }))
        );
      }

      // Salva os CBOs (até 3) como confirmados
      if (candidatoData && cbos.length) {
        try { await syncCandidatoCbos(candidatoData.id, cbos); }
        catch (e: any) { console.warn("sync cbos falhou", e?.message || e); }
      }

      toast.success("Cadastro realizado com sucesso!", { description: "Bem-vindo ao HubConecta!" });
      // Aguarda o trigger do banco criar o papel 'candidato' antes de navegar,
      // evitando tela em branco (ProtectedRoute mostra spinner enquanto roles=[]).
      for (let i = 0; i < 10; i++) {
        const { data: rolesData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", authData.user.id);
        if (rolesData && rolesData.length > 0) break;
        await new Promise((r) => setTimeout(r, 400));
      }
      // Força reload para o AuthContext reconstruir sessão + roles do zero.
      window.location.assign("/candidato");
      return;
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex flex-1 items-start justify-center px-4 py-8">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl">Cadastre seu perfil</CardTitle>
            <CardDescription>{STEPS[step].label}</CardDescription>

            {/* Progress bar */}
            <div className="mt-6 flex items-center justify-between gap-1">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                const done = i < step;
                const active = i === step;
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                        done
                          ? "bg-accent text-accent-foreground"
                          : active
                          ? "bg-secondary text-secondary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {done ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                    </div>
                    <span className={`text-xs hidden sm:block ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                      {s.label}
                    </span>
                    {/* progress line */}
                    {i < STEPS.length - 1 && (
                      <div className="absolute" />
                    )}
                  </div>
                );
              })}
            </div>
            {/* Bar below */}
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-secondary transition-all duration-300"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>
          </CardHeader>

          <CardContent>
            {/* Step 0 — Quem sou eu */}
            {step === 0 && (
              <div className="space-y-4 animate-fade-in">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Nome completo *</Label>
                    <Input required value={nomeCompleto} onChange={(e) => setNomeCompleto(e.target.value)} placeholder="Seu nome completo" />
                  </div>
                  <div className="space-y-2">
                    <Label>Como prefere ser chamado(a)</Label>
                    <Input value={comoChamar} onChange={(e) => setComoChamar(e.target.value)} placeholder="Ex: Ana" />
                  </div>
                </div>
                {/* Anti-duplicate banners */}
                {emailStatus === "inactive" && (
                  <Alert className="border-yellow-400 bg-yellow-50">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800">
                      Você já tem cadastro conosco! Clique abaixo para ativar sua conta em vez de criar um novo perfil.
                      <Button variant="link" className="ml-1 p-0 h-auto text-yellow-800 font-semibold underline" onClick={() => navigate(`/ativar-conta?email=${encodeURIComponent(email)}`)}>
                        Ativar minha conta
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}
                {emailStatus === "active" && (
                  <Alert className="border-blue-400 bg-blue-50">
                    <Info className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                      Este e-mail já tem conta ativa.{" "}
                      <Button variant="link" className="ml-1 p-0 h-auto text-blue-800 font-semibold underline" onClick={() => navigate("/login")}>
                        Fazer login
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Email *</Label>
                    <Input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setEmailStatus(null); }} onBlur={(e) => checkEmail(e.target.value)} placeholder="seu@email.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>Senha * (mín. 6 caracteres)</Label>
                    <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Sexo</Label>
                    <Select value={sexo} onValueChange={setSexo}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="masculino">Masculino</SelectItem>
                        <SelectItem value="feminino">Feminino</SelectItem>
                        <SelectItem value="outro">Outro</SelectItem>
                        <SelectItem value="prefiro_nao_dizer">Prefiro não dizer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Data de nascimento</Label>
                    <DateBRInput value={dataNascimento} onChange={setDataNascimento} />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Telefone</Label>
                    <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(81) 99999-9999" />
                  </div>
                  <div className="space-y-2">
                    <Label>Telefone secundário (opcional)</Label>
                    <Input value={telefoneSecundario} onChange={(e) => setTelefoneSecundario(e.target.value)} placeholder="(81) 99999-9999" />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-6">
                  <div className="space-y-2 sm:col-span-2">
                    <Label>CEP</Label>
                    <Input value={cep} onChange={(e) => setCep(e.target.value.replace(/\D/g, "").slice(0, 8))} placeholder="00000000" inputMode="numeric" maxLength={8} />
                  </div>
                  <div className="space-y-2 sm:col-span-3">
                    <Label>Endereço (rua / avenida)</Label>
                    <Input value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, avenida..." />
                  </div>
                  <div className="space-y-2 sm:col-span-1">
                    <Label>Número</Label>
                    <Input value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="Nº" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Complemento</Label>
                    <Input value={complemento} onChange={(e) => setComplemento(e.target.value)} placeholder="Apto, bloco, referência" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Bairro</Label>
                    <Input value={bairro} onChange={(e) => setBairro(e.target.value)} />
                  </div>
                  <div className="space-y-2 sm:col-span-1">
                    <Label>UF</Label>
                    <Input value={estado} onChange={(e) => setEstado(e.target.value.toUpperCase().slice(0, 2))} maxLength={2} placeholder="PE" />
                  </div>
                  <div className="space-y-2 sm:col-span-6">
                    <Label>Cidade</Label>
                    <Input value={cidade} onChange={(e) => setCidade(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {/* Step 1 — Minha formação */}
            {step === 1 && (
              <div className="space-y-4 animate-fade-in">
                <div className="space-y-2">
                  <Label>Escolaridade</Label>
                  <Select value={escolaridade} onValueChange={setEscolaridade}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fundamental_incompleto">Fundamental Incompleto</SelectItem>
                      <SelectItem value="fundamental_completo">Fundamental Completo</SelectItem>
                      <SelectItem value="medio_incompleto">Médio Incompleto</SelectItem>
                      <SelectItem value="medio_completo">Médio Completo</SelectItem>
                      <SelectItem value="superior_incompleto">Superior Incompleto</SelectItem>
                      <SelectItem value="superior_completo">Superior Completo</SelectItem>
                      <SelectItem value="pos_graduacao">Pós-graduação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Cursos técnicos / profissionalizantes</Label>
                  <Textarea value={cursosTecnicos} onChange={(e) => setCursosTecnicos(e.target.value)} placeholder="Liste seus cursos técnicos, certificações..." />
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox id="matriculado" checked={matriculado} onCheckedChange={(v) => setMatriculado(!!v)} />
                  <Label htmlFor="matriculado">Estou matriculado(a) em algum curso atualmente</Label>
                </div>
                <div className="space-y-2">
                  <Label>Idiomas</Label>
                  <Input value={idioma} onChange={(e) => setIdioma(e.target.value)} placeholder="Ex: Inglês básico, Espanhol intermediário" />
                </div>
              </div>
            )}

            {/* Step 2 — Minha situação */}
            {step === 2 && (
              <div className="space-y-4 animate-fade-in">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Situação atual</Label>
                    <Select value={situacaoAtual} onValueChange={setSituacaoAtual}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="empregado">Empregado</SelectItem>
                        <SelectItem value="desempregado">Desempregado</SelectItem>
                        <SelectItem value="autonomo">Autônomo</SelectItem>
                        <SelectItem value="estudante">Estudante</SelectItem>
                        <SelectItem value="primeiro_emprego">Buscando primeiro emprego</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-full space-y-2">
                    <Label>Profissões de interesse (CBO — até 3) — opcional</Label>
                    <CBOsMultiSelect
                      value={cbos}
                      onChange={(v) => {
                        setCbos(v);
                        setCboCodigo(v[0]?.codigo || "");
                        setCboTitulo(v[0]?.titulo || "");
                      }}
                    />
                    <p className="text-xs text-muted-foreground">
                      Se não souber, deixe em branco — nosso sistema sugere automaticamente com base no seu perfil.
                    </p>
                  </div>
                  <div className="col-span-full space-y-2">
                    <Label>Áreas de atuação desejadas</Label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {selectedAreas.map((areaId) => {
                        const area = areasDB?.find((a) => a.id === areaId);
                        return area ? (
                          <Badge key={areaId} variant="secondary" className="gap-1">
                            {area.nome}
                            <button type="button" onClick={() => setSelectedAreas(selectedAreas.filter((id) => id !== areaId))}>
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ) : null;
                      })}
                    </div>
                    {Object.entries(areasBySetor).map(([setor, areas]) => (
                      <div key={setor} className="mb-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">{setor}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {areas!.map((a) => {
                            const selected = selectedAreas.includes(a.id);
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => selected
                                  ? setSelectedAreas(selectedAreas.filter((id) => id !== a.id))
                                  : setSelectedAreas([...selectedAreas, a.id])
                                }
                                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                  selected
                                    ? "border-secondary bg-secondary/10 text-secondary"
                                    : "border-border bg-card text-muted-foreground hover:border-secondary/50"
                                }`}
                              >
                                {a.nome}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>CNH</Label>
                  <Select value={cnh} onValueChange={setCnh}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nao_possui">Não possui</SelectItem>
                      <SelectItem value="ACC">ACC — Ciclomotores (até 50cc)</SelectItem>
                      <SelectItem value="A">A — Moto, motoneta, triciclo</SelectItem>
                      <SelectItem value="B">B — Carro de passeio, SUV (até 3.500 kg)</SelectItem>
                      <SelectItem value="C">C — Caminhão (acima de 3.500 kg)</SelectItem>
                      <SelectItem value="D">D — Ônibus, micro-ônibus (+8 lugares)</SelectItem>
                      <SelectItem value="E">E — Carreta, bitrem, reboque pesado</SelectItem>
                      <SelectItem value="AB">AB — Moto + carro</SelectItem>
                      <SelectItem value="AC">AC — Moto + caminhão</SelectItem>
                      <SelectItem value="AD">AD — Moto + ônibus</SelectItem>
                      <SelectItem value="AE">AE — Moto + categoria E</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox id="pcd" checked={isPcd} onCheckedChange={(v) => setIsPcd(!!v)} />
                    <Label htmlFor="pcd">Sou pessoa com deficiência (PCD)</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox id="mei" checked={temMei} onCheckedChange={(v) => setTemMei(!!v)} />
                    <Label htmlFor="mei">Tenho MEI</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox id="empreender" checked={querEmpreender} onCheckedChange={(v) => setQuerEmpreender(!!v)} />
                    <Label htmlFor="empreender">Tenho interesse em empreender</Label>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3 — Meus planos */}
            {step === 3 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2">
                  <Checkbox id="curso_interesse" checked={interesseCurso} onCheckedChange={(v) => setInteresseCurso(!!v)} />
                  <Label htmlFor="curso_interesse">Tenho interesse em cursos de qualificação</Label>
                </div>
                <div className="space-y-2">
                  <Label>Horário preferido para cursos</Label>
                  <Select value={horarioPreferido} onValueChange={setHorarioPreferido}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="matutino">Matutino</SelectItem>
                      <SelectItem value="vespertino">Vespertino</SelectItem>
                      <SelectItem value="noturno">Noturno</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Canal preferido de contato</Label>
                  <Select value={canalPreferido} onValueChange={setCanalPreferido}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="mt-6 flex gap-3">
              {step > 0 && (
                <Button type="button" variant="outline" className="flex-1" onClick={() => setStep(step - 1)}>
                  Voltar
                </Button>
              )}
              {step < 3 ? (
                <Button
                  type="button"
                  className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  disabled={!canNext()}
                  onClick={() => setStep(step + 1)}
                >
                  Próximo
                </Button>
              ) : (
                <Button
                  type="button"
                  className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  disabled={loading}
                  onClick={handleSubmit}
                >
                  {loading ? "Cadastrando..." : "Finalizar cadastro"}
                </Button>
              )}
            </div>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link to="/login" className="text-secondary hover:underline font-medium">Entrar</Link>
            </p>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
