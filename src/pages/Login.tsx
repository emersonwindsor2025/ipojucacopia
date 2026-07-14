import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { roleHomePath } from "@/lib/authPaths";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [waitingForRole, setWaitingForRole] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, role, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const nextParam = searchParams.get("next");
  // Only accept same-origin relative paths as `next` to avoid open redirects.
  const safeNext =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : null;

  const redirectByRole = useCallback(
    (r: string) => {
      if (safeNext) {
        window.location.href = safeNext;
        return;
      }
      navigate(roleHomePath(r) ?? "/candidato", { replace: true });
    },
    [safeNext, navigate]
  );

  // Redirect already logged-in users
  useEffect(() => {
    if (!authLoading && user && role && !waitingForRole) {
      redirectByRole(role);
    }
  }, [authLoading, user, role, waitingForRole, redirectByRole]);

  // When auth finishes loading and we have user+role after login, redirect
  useEffect(() => {
    if (waitingForRole && !authLoading && user && role) {
      redirectByRole(role);
      setWaitingForRole(false);
      setLoading(false);
    }
  }, [waitingForRole, authLoading, user, role, redirectByRole]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast({ title: "Erro ao entrar", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }
    // Signal that we're waiting for AuthContext to load the role
    setWaitingForRole(true);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setForgotLoading(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: "Enviamos um link",
      description: "Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha.",
    });
    setForgotOpen(false);
    setForgotEmail("");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Entrar no HubConecta</CardTitle>
            <CardDescription>Use seu email e senha para acessar</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Entrando..." : "Entrar"}
              </Button>
            </form>
            <div className="mt-3 text-center">
              {!forgotOpen ? (
                <button
                  type="button"
                  onClick={() => { setForgotOpen(true); setForgotEmail(email); }}
                  className="text-sm text-muted-foreground hover:text-secondary hover:underline"
                >
                  Esqueci minha senha
                </button>
              ) : (
                <form onSubmit={handleForgot} className="mt-3 space-y-2 rounded-md border p-3 text-left">
                  <Label htmlFor="forgot-email" className="text-xs">Seu e-mail de cadastro</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="seu@email.com"
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={forgotLoading} className="flex-1">
                      {forgotLoading ? "Enviando..." : "Enviar link de redefinição"}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setForgotOpen(false)}>
                      Cancelar
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
