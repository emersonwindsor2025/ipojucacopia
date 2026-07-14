import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Plus, Search, KeyRound, Mail, Trash2, ShieldCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type Role = "admin" | "secretaria" | "atendente" | "empresa" | "candidato";
const ALL_ROLES: Role[] = ["admin", "secretaria", "atendente", "empresa", "candidato"];

interface UserRow {
  id: string;
  email: string | null;
  phone: string | null;
  nome: string | null;
  roles: Role[];
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  banned_until: string | null;
}

const roleColors: Record<Role, string> = {
  admin: "bg-destructive text-destructive-foreground",
  secretaria: "bg-primary text-primary-foreground",
  atendente: "bg-accent text-accent-foreground",
  empresa: "bg-secondary text-secondary-foreground",
  candidato: "bg-accent text-accent-foreground",
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function AdminUsuariosPanel() {
  const qc = useQueryClient();
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("todos");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [resetting, setResetting] = useState<UserRow | null>(null);
  const [deleting, setDeleting] = useState<UserRow | null>(null);

  const invoke = async (body: any) => {
    const { data, error } = await supabase.functions.invoke("admin-gestao-usuarios", { body });
    if (error) throw error;
    if ((data as any)?.error) throw new Error((data as any).error);
    return data;
  };

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-users", search],
    queryFn: async () => {
      const res: any = await invoke({ action: "list", search, per_page: 200 });
      return res.users as UserRow[];
    },
  });

  const filtered = (data ?? []).filter((u) => {
    if (roleFilter === "todos") return true;
    if (roleFilter === "sem_papel") return u.roles.length === 0;
    return u.roles.includes(roleFilter as Role);
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["admin-roles"] });
    qc.invalidateQueries({ queryKey: ["admin-roles-count"] });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
        <CardTitle className="text-base">
          Gestão de Usuários ({filtered.length})
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar email, nome, telefone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-72 pl-8"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="todos">Todos os papéis</option>
            {ALL_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            <option value="sem_papel">Sem papel</option>
          </select>
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Atualizar
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Novo usuário
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome / Email</TableHead>
                <TableHead>Papéis</TableHead>
                <TableHead>Criado</TableHead>
                <TableHead>Último acesso</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="py-10 text-center"><Loader2 className="inline h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Nenhum usuário encontrado</TableCell></TableRow>
              ) : filtered.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="font-medium">{u.nome || u.email || "—"}</div>
                    {u.nome && <div className="text-xs text-muted-foreground">{u.email}</div>}
                    {u.phone && <div className="text-xs text-muted-foreground">{u.phone}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.length === 0
                        ? <Badge variant="outline">sem papel</Badge>
                        : u.roles.map((r) => (
                          <span key={r} className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${roleColors[r]}`}>{r}</span>
                        ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">{formatDate(u.created_at)}</TableCell>
                  <TableCell className="text-xs">{formatDate(u.last_sign_in_at)}</TableCell>
                  <TableCell>
                    {u.email_confirmed_at
                      ? <Badge variant="default">confirmado</Badge>
                      : <Badge variant="secondary">não confirmado</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" title="Editar papéis" onClick={() => setEditing(u)}>
                        <ShieldCheck className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" title="Redefinir senha" onClick={() => setResetting(u)}>
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm" variant="ghost" title="Enviar e-mail de recuperação"
                        onClick={async () => {
                          try {
                            await invoke({ action: "send_recovery", email: u.email });
                            toast.success("E-mail de recuperação enviado");
                          } catch (e: any) { toast.error(e.message); }
                        }}
                      >
                        <Mail className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm" variant="ghost"
                        className="text-destructive hover:text-destructive"
                        title="Excluir usuário"
                        disabled={u.id === currentUser?.id}
                        onClick={() => setDeleting(u)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <CreateUserDialog
        open={creating}
        onOpenChange={setCreating}
        invoke={invoke}
        onCreated={invalidateAll}
      />
      <EditRolesDialog
        user={editing}
        onClose={() => setEditing(null)}
        invoke={invoke}
        isSelf={editing?.id === currentUser?.id}
        onSaved={invalidateAll}
      />
      <ResetPasswordDialog
        user={resetting}
        onClose={() => setResetting(null)}
        invoke={invoke}
      />
      <DeleteUserDialog
        user={deleting}
        onClose={() => setDeleting(null)}
        invoke={invoke}
        onDeleted={invalidateAll}
      />
    </Card>
  );
}

function CreateUserDialog({ open, onOpenChange, invoke, onCreated }: {
  open: boolean; onOpenChange: (b: boolean) => void;
  invoke: (b: any) => Promise<any>; onCreated: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nome, setNome] = useState("");
  const [roles, setRoles] = useState<Role[]>(["candidato"]);

  const m = useMutation({
    mutationFn: async () => invoke({ action: "create", email, password, nome, new_roles: roles }),
    onSuccess: () => {
      toast.success("Usuário criado");
      setEmail(""); setPassword(""); setNome(""); setRoles(["candidato"]);
      onOpenChange(false);
      onCreated();
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar usuário"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo usuário</DialogTitle>
          <DialogDescription>O usuário será criado com email confirmado.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => { e.preventDefault(); if (!email || password.length < 6) { toast.error("E-mail e senha (mín. 6) obrigatórios"); return; } m.mutate(); }}
          className="space-y-3"
        >
          <div className="space-y-2"><Label>Nome</Label><Input value={nome} onChange={(e) => setNome(e.target.value)} /></div>
          <div className="space-y-2"><Label>E-mail *</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="space-y-2"><Label>Senha * (mín. 6)</Label><Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <div className="space-y-2">
            <Label>Papéis</Label>
            <div className="grid grid-cols-2 gap-2">
              {ALL_ROLES.map((r) => (
                <label key={r} className="flex items-center gap-2 rounded border border-input p-2 text-sm">
                  <Checkbox
                    checked={roles.includes(r)}
                    onCheckedChange={(c) => setRoles((prev) => c ? [...prev, r] : prev.filter((x) => x !== r))}
                  />
                  {r}
                </label>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={m.isPending}>
              {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Criar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditRolesDialog(props: {
  user: UserRow | null; onClose: () => void;
  invoke: (b: any) => Promise<any>; onSaved: () => void; isSelf: boolean;
}) {
  // Force remount per user to reset internal state cleanly
  return props.user
    ? <EditRolesDialogInner key={props.user.id} {...props} user={props.user} />
    : null;
}

function EditRolesDialogInner({ user, onClose, invoke, onSaved, isSelf }: {
  user: UserRow | null; onClose: () => void;
  invoke: (b: any) => Promise<any>; onSaved: () => void; isSelf: boolean;
}) {
  const [selected, setSelected] = useState<Role[]>(user?.roles ?? []);

  const m = useMutation({
    mutationFn: async () => invoke({ action: "update_roles", user_id: user!.id, new_roles: selected }),
    onSuccess: () => { toast.success("Papéis atualizados"); onSaved(); onClose(); },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  return (
    <Dialog open={!!user} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar papéis</DialogTitle>
          <DialogDescription>{user?.email}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          {ALL_ROLES.map((r) => (
            <label key={r} className="flex items-center gap-2 rounded border border-input p-2 text-sm">
              <Checkbox
                checked={selected.includes(r)}
                onCheckedChange={(c) => setSelected((prev) => c ? [...prev, r] : prev.filter((x) => x !== r))}
              />
              {r}
            </label>
          ))}
        </div>
        {isSelf && (
          <p className="text-xs text-muted-foreground">
            Você não pode remover seu próprio papel de admin.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>
            {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose, invoke }: {
  user: UserRow | null; onClose: () => void; invoke: (b: any) => Promise<any>;
}) {
  const [password, setPassword] = useState("");
  const m = useMutation({
    mutationFn: async () => invoke({ action: "reset_password", user_id: user!.id, password }),
    onSuccess: () => { toast.success("Senha redefinida"); setPassword(""); onClose(); },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  return (
    <Dialog open={!!user} onOpenChange={(o) => { if (!o) { setPassword(""); onClose(); } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir senha</DialogTitle>
          <DialogDescription>{user?.email}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); if (password.length < 6) { toast.error("Mín. 6 caracteres"); return; } m.mutate(); }} className="space-y-3">
          <div className="space-y-2">
            <Label>Nova senha *</Label>
            <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { setPassword(""); onClose(); }}>Cancelar</Button>
            <Button type="submit" disabled={m.isPending}>
              {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Redefinir
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteUserDialog({ user, onClose, invoke, onDeleted }: {
  user: UserRow | null; onClose: () => void; invoke: (b: any) => Promise<any>; onDeleted: () => void;
}) {
  const m = useMutation({
    mutationFn: async () => invoke({ action: "delete", user_id: user!.id }),
    onSuccess: () => { toast.success("Usuário excluído"); onDeleted(); onClose(); },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  return (
    <AlertDialog open={!!user} onOpenChange={(o) => { if (!o) onClose(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação removerá permanentemente o login de <strong>{user?.email}</strong> e todos os seus papéis.
            Dados em outras tabelas (candidatos, empresas) NÃO serão removidos.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={m.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={m.isPending}
            onClick={(e) => { e.preventDefault(); m.mutate(); }}
          >
            {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}