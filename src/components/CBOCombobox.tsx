import { useEffect, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ChevronsUpDown, Check, X, Briefcase } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Combobox reutilizável para selecionar uma ocupação no catálogo CBO (cbos_ref).
 * Use sempre que houver indicação de profissão (vagas, perfil de candidato, etc.)
 * para garantir padronização e exibição do código oficial.
 */
export function CBOCombobox({
  codigo,
  titulo,
  onChange,
  placeholder = "Buscar CBO (código ou cargo)",
  className,
}: {
  codigo: string;
  titulo: string;
  onChange: (codigo: string, titulo: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ codigo: string; titulo: string; familia: string | null }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handle = setTimeout(async () => {
      setLoading(true);
      const q = query.trim();
      let req = supabase.from("cbos_ref").select("codigo, titulo, familia").order("titulo").limit(30);
      if (q.length >= 2) {
        if (/^\d+$/.test(q)) req = req.ilike("codigo", `${q}%`);
        else req = req.ilike("titulo", `%${q}%`);
      }
      const { data, error } = await req;
      if (!error && data) setResults(data);
      setLoading(false);
    }, 200);
    return () => clearTimeout(handle);
  }, [query, open]);

  const label = codigo ? `${codigo} — ${titulo}` : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox" className={cn("w-full justify-between font-normal", className)}>
          <span className={`truncate ${codigo ? "" : "text-muted-foreground"}`}>{label}</span>
          <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          setTimeout(() => { document.body.style.pointerEvents = ""; }, 0);
        }}
      >
        <Command shouldFilter={false}>
          <CommandInput placeholder="Digite código ou cargo..." value={query} onValueChange={setQuery} />
          <CommandList>
            {loading && <div className="py-3 text-center text-xs text-muted-foreground">Buscando...</div>}
            {!loading && results.length === 0 && <CommandEmpty>Nenhum CBO encontrado.</CommandEmpty>}
            <CommandGroup>
              {results.map((c) => (
                <CommandItem
                  key={c.codigo}
                  value={c.codigo}
                  onSelect={() => {
                    onChange(c.codigo, c.titulo);
                    setOpen(false);
                  }}
                >
                  <Check className={`mr-2 h-4 w-4 ${codigo === c.codigo ? "opacity-100" : "opacity-0"}`} />
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm truncate">
                      <strong>{c.codigo}</strong> — {c.titulo}
                    </span>
                    {c.familia && <span className="text-[10px] text-muted-foreground truncate">{c.familia}</span>}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
        {codigo && (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-xs"
              onClick={() => {
                onChange("", "");
                setOpen(false);
              }}
            >
              <X className="h-3 w-3 mr-1" /> Limpar seleção
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/**
 * Badge compacto para exibir o código CBO ao lado de qualquer indicação de profissão.
 * Renderiza nada se não houver código.
 */
export function CBOBadge({
  codigo,
  titulo,
  className,
  showTitulo = false,
}: {
  codigo?: string | null;
  titulo?: string | null;
  className?: string;
  showTitulo?: boolean;
}) {
  if (!codigo) return null;
  return (
    <Badge variant="outline" className={cn("font-mono text-[10px] gap-1", className)} title={titulo || undefined}>
      <Briefcase className="h-2.5 w-2.5" />
      CBO {codigo}
      {showTitulo && titulo && <span className="font-sans font-normal">· {titulo}</span>}
    </Badge>
  );
}