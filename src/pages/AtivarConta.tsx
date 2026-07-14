import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { Eye, EyeOff, ShieldCheck, AlertTriangle, Info } from "lucide-react";

export default function AtivarConta() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get("email") ?? "";

  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<null | "not_found" | "already_active">(null);
  const [comoChamar, setComoChamar] = useState("");

  const handleActivate = async () => {
    setErrorState(null);

    if (!email || !email.includes("@")) {
      toast.error("Informe um e-mail válido");
      return;
    }
    if (password.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("As senhas não conferem");
      return;
    }

    setLoading(true);

    // Check if email exists in candidatos
    const { data: checkResult } = await supabase.rpc("check_candidato_email", {
      p_email: email,
    });

    const result = checkResult as any;

    if (!result || !result.exists) {
      setErrorState("not_found");
      setLoading(false);
      return;
    }

    if (result.conta_ativa && !result.is_imported) {
      setErrorState("already_active");
      setLoading(false);
      return;
    }

    setComoChamar(result.como_chamar || "");

    // Sign up — trigger will auto-link user_id
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });

    if (authError) {
      if (authError.message?.includes("already registered")) {
        setErrorState("already_active");
      } else {
        toast.error("Erro ao ativar conta", { description: authError.message });
      }
      setLoading(false);
      return;
    }

    if (authData.user) {
      const name = result.como_chamar || "candidato(a)";
      toast.success(`Bem-vindo(a), ${name}!`, {
        description: "Seu perfil está pronto.",
      });
      navigate("/candidato");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <ShieldCheck className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-xl">Ative sua conta</CardTitle>
            <CardDescription className="text-base">
              Seu cadastro já existe. Crie uma senha para acessar suas oportunidades em Ipojuca.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Error: email not found */}
            {errorState === "not_found" && (
              <Alert className="border-yellow-400 bg-yellow-50">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-yellow-800">
                  E-mail não encontrado na nossa base. Deseja criar seu perfil do zero?
                  <Button
                    variant="link"
                    className="ml-1 p-0 h-auto text-yellow-800 font-semibold underline"
                    onClick={() => navigate("/cadastro")}
                  >
                    Criar perfil
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {/* Error: already active */}
            {errorState === "already_active" && (
              <Alert className="border-blue-400 bg-blue-50">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  Conta já ativa! Faça login para acessar.
                  <Button
                    variant="link"
                    className="ml-1 p-0 h-auto text-blue-800 font-semibold underline"
                    onClick={() => navigate("/login")}
                  >
                    Fazer login
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrorState(null); }}
                readOnly={!!emailParam}
                disabled={!!emailParam}
                placeholder="seu@email.com"
                className={emailParam ? "bg-muted" : ""}
              />
            </div>

            <div className="space-y-2">
              <Label>Senha (mínimo 6 caracteres)</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Confirmar senha</Label>
              <Input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-destructive">As senhas não conferem</p>
              )}
            </div>

            <Button
              className="w-full bg-[hsl(207,64%,28%)] text-white hover:bg-[hsl(207,64%,22%)]"
              disabled={loading || !email || password.length < 6 || password !== confirmPassword}
              onClick={handleActivate}
            >
              {loading ? "Ativando..." : "Ativar minha conta"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link to="/login" className="text-primary hover:underline font-medium">
                Entrar
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
