import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

const HOME_BY_ROLE: Record<string, string> = {
  admin: "/admin",
  secretaria: "/secretaria",
  atendente: "/atendimentos/novo",
  empresa: "/empresa",
  candidato: "/candidato",
};

export function roleHomePath(role: AppRole | string | null | undefined): string {
  if (!role) return "/login";
  return HOME_BY_ROLE[role] ?? "/login";
}