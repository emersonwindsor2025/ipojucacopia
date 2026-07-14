import { CBOCombobox } from "@/components/CBOCombobox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowUp, Plus, Trash2, Star } from "lucide-react";
import type { CandidatoCbo } from "@/lib/candidatoCbos";

/**
 * Componente para selecionar até 3 CBOs do candidato. O primeiro item é
 * considerado principal e sincronizado com `candidatos.cbo_codigo`.
 */
export function CBOsMultiSelect({
  value,
  onChange,
  max = 3,
}: {
  value: CandidatoCbo[];
  onChange: (v: CandidatoCbo[]) => void;
  max?: number;
}) {
  const list = (value || []).slice(0, max);

  const setAt = (i: number, next: CandidatoCbo) => {
    const novo = [...list];
    novo[i] = next;
    onChange(novo.filter((c) => c.codigo));
  };
  const removeAt = (i: number) => {
    const novo = list.filter((_, idx) => idx !== i);
    onChange(novo);
  };
  const promote = (i: number) => {
    if (i === 0) return;
    const novo = [...list];
    const [item] = novo.splice(i, 1);
    novo.unshift(item);
    onChange(novo);
  };
  const addSlot = () => {
    if (list.length >= max) return;
    onChange([...list, { codigo: "", titulo: "" }]);
  };

  // Garante sempre pelo menos 1 slot visível
  const slots = list.length ? list : [{ codigo: "", titulo: "" }];

  return (
    <div className="space-y-2">
      {slots.map((c, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <CBOCombobox
              codigo={c.codigo}
              titulo={c.titulo}
              onChange={(cod, tit) => setAt(i, { codigo: cod, titulo: tit })}
              placeholder={i === 0 ? "CBO principal (obrigatório se preencher)" : `CBO alternativo ${i + 1}`}
            />
          </div>
          <div className="flex items-center gap-1 pt-1">
            {i === 0 ? (
              <Badge variant="secondary" className="gap-1 shrink-0">
                <Star className="h-3 w-3" /> Principal
              </Badge>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Definir como principal"
                onClick={() => promote(i)}
                disabled={!c.codigo}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
            {(c.codigo || i > 0) && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive"
                title="Remover"
                onClick={() => removeAt(i)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      ))}

      {list.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={addSlot} className="gap-1">
          <Plus className="h-3 w-3" /> Adicionar outro CBO {list.length ? `(${list.length}/${max})` : ""}
        </Button>
      )}
      <p className="text-[11px] text-muted-foreground">
        Até {max} ocupações. O 1º é o principal e vale no matching como profissão de referência; os demais ampliam as vagas compatíveis.
      </p>
    </div>
  );
}