import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import type { Database } from "@/integrations/supabase/types";
import { roleHomePath } from "@/lib/authPaths";
import { useToast } from "@/hooks/use-toast";
import { useRef } from "react";

type AppRole = Database["public"]["Enums"]["app_role"];

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, roles, loading } = useAuth();
  const { toast } = useToast();
  const notifiedRef = useRef(false);

  // Show spinner while auth context is loading, or when user exists but roles
  // haven't arrived yet (avoids flashing a redirect during deep-link refresh).
  if (loading || (user && roles.length === 0)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.some((r) => roles.includes(r))) {
    const primary = roles[0] ?? null;
    const home = roleHomePath(primary);
    if (!notifiedRef.current) {
      notifiedRef.current = true;
      toast({
        title: "Acesso restrito",
        description: "Você não tem permissão para acessar esta página.",
        variant: "destructive",
      });
    }
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}
