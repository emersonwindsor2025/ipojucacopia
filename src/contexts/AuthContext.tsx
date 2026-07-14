import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  roles: AppRole[];
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  role: null,
  roles: [],
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRole = async (userId: string) => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    // Em caso de erro (rede instável, token em refresh), NÃO limpa os papéis
    // já carregados — evita que ProtectedRoute redirecione no piscar.
    if (error) return;
    const list = (data ?? []).map((r) => r.role as AppRole);
    // Prioridade: admin > secretaria > atendente > empresa > candidato
    const priority: AppRole[] = ["admin", "secretaria", "atendente", "empresa", "candidato"];
    const primary = priority.find((p) => list.includes(p)) ?? list[0] ?? null;
    setRoles(list);
    setRole(primary);
  };

  useEffect(() => {
    let mounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        setSession(session);
        setUser(session?.user ?? null);
        // Só refaz fetchRole em eventos relevantes — TOKEN_REFRESHED em background
        // não deve disparar nova consulta (causa flicker em páginas protegidas).
        if (session?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "USER_UPDATED")) {
          setTimeout(async () => {
            if (!mounted) return;
            await fetchRole(session.user.id);
            if (mounted) setLoading(false);
          }, 0);
        } else if (!session?.user && event === "SIGNED_OUT") {
          setRole(null);
          setRoles([]);
          setLoading(false);
        } else if (!session?.user) {
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchRole(session.user.id);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
    setRoles([]);
  };

  return (
    <AuthContext.Provider value={{ user, session, role, roles, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
