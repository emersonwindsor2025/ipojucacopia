import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, Menu, X, BookOpen, Activity, Headphones } from "lucide-react";
import { useState } from "react";
import logoIpojuca from "@/assets/logo-ipojuca.png";
import { APP_VERSION, APP_BUILD_DATE } from "@/lib/version";

export function Header() {
  const { user, role, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    role === "admin" ? "/admin"
    : role === "secretaria" ? "/secretaria"
    : role === "atendente" ? "/atendimentos/novo"
    : role === "empresa" ? "/empresa"
    : "/candidato";

  return (
    <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src={logoIpojuca} alt="Prefeitura de Ipojuca" className="h-10 w-auto" />
          <span className="text-xl font-bold text-foreground">
            Hub<span className="text-secondary">Conecta</span>
          </span>
          <span
            className="hidden sm:inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            title={`Build ${APP_BUILD_DATE}`}
          >
            v{APP_VERSION}
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {role === "admin" ? (
                <>
                  <Button variant="ghost" asChild size="sm"><Link to="/admin">Admin</Link></Button>
                  <Button variant="ghost" asChild size="sm"><Link to="/secretaria">Secretaria</Link></Button>
                  <Button variant="ghost" asChild size="sm"><Link to="/empresa">Empresa</Link></Button>
                  <Button variant="ghost" asChild size="sm"><Link to="/candidato">Candidato</Link></Button>
                </>
              ) : (
                <Button variant="ghost" asChild>
                  <Link to={dashboardPath}>Meu Painel</Link>
                </Button>
              )}
              <Button variant="ghost" asChild size="sm">
                <Link to="/manual"><BookOpen className="mr-1 h-4 w-4" /> Manual</Link>
              </Button>
              <Button variant="ghost" asChild size="sm">
                <Link to="/treinamento"><BookOpen className="mr-1 h-4 w-4" /> Treinamento</Link>
              </Button>
              <Button variant="ghost" asChild size="sm">
                <Link to="/status"><Activity className="mr-1 h-4 w-4" /> Status</Link>
              </Button>
              {(role === "secretaria" || role === "admin" || role === "atendente") && (
                <Button variant="ghost" asChild size="sm">
                  <Link to="/atendimentos/novo"><Headphones className="mr-1 h-4 w-4" /> Atendimento</Link>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="mr-1 h-4 w-4" /> Sair
              </Button>
            </>
          ) : null}
        </nav>

        {/* Mobile toggle */}
        <button className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t bg-card p-4 md:hidden">
          <div className="flex flex-col gap-2">
            {user ? (
              <>
                {role === "admin" ? (
                  <>
                    <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}><Link to="/admin">Admin</Link></Button>
                    <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}><Link to="/secretaria">Secretaria</Link></Button>
                    <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}><Link to="/empresa">Empresa</Link></Button>
                    <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}><Link to="/candidato">Candidato</Link></Button>
                  </>
                ) : (
                  <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}>
                    <Link to={dashboardPath}>Meu Painel</Link>
                  </Button>
                )}
                <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}>
                  <Link to="/manual"><BookOpen className="mr-1 h-4 w-4" /> Manual</Link>
                </Button>
                <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}>
                  <Link to="/treinamento"><BookOpen className="mr-1 h-4 w-4" /> Treinamento</Link>
                </Button>
                <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}>
                  <Link to="/status"><Activity className="mr-1 h-4 w-4" /> Status</Link>
                </Button>
                {(role === "secretaria" || role === "admin" || role === "atendente") && (
                  <Button variant="ghost" asChild className="justify-start" onClick={() => setMobileOpen(false)}>
                    <Link to="/atendimentos/novo"><Headphones className="mr-1 h-4 w-4" /> Novo atendimento</Link>
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => { signOut(); setMobileOpen(false); }}>
                  <LogOut className="mr-1 h-4 w-4" /> Sair
                </Button>
              </>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}
