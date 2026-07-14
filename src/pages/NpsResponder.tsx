import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Star, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

const FN_URL = `https://qjlrkjslcppmqigpnzoc.supabase.co/functions/v1/responder-nps`;
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFqbHJranNsY3BwbXFpZ3Buem9jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNzAwODksImV4cCI6MjA5MDk0NjA4OX0.Eszx2DXOHjbsjRYTirFv9w3Dr0lo2uQnijpmKbAdi0U";

interface Info { protocolo: string; nome: string; encaminhamento: string; ja_respondido: boolean; nota: number | null; }

export default function NpsResponder() {
  const { token = "" } = useParams();
  const [info, setInfo] = useState<Info | null>(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [nota, setNota] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${FN_URL}?token=${encodeURIComponent(token)}`, {
          headers: { apikey: ANON, Authorization: `Bearer ${ANON}` },
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "erro");
        setInfo(d);
        if (d.ja_respondido) { setEnviado(true); setNota(d.nota); }
      } catch (e: any) {
        toast({ title: "Link inválido", description: e.message, variant: "destructive" });
      } finally { setLoading(false); }
    })();
  }, [token]);

  const enviar = async (n: number) => {
    setNota(n);
    setEnviando(true);
    try {
      const r = await fetch(FN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: ANON, Authorization: `Bearer ${ANON}` },
        body: JSON.stringify({ token, nota: n }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "erro");
      setEnviado(true);
    } catch (e: any) {
      toast({ title: "Não foi possível enviar", description: e.message, variant: "destructive" });
    } finally { setEnviando(false); }
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-start justify-center p-4">
      <div className="w-full max-w-md py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#1A5276]">
              <Star className="h-5 w-5 text-amber-500" />
              Pesquisa de satisfação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></div>
            ) : !info ? (
              <p className="text-sm text-muted-foreground">Link inválido ou expirado.</p>
            ) : enviado ? (
              <div className="text-center py-6 space-y-2">
                <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-600" />
                <p className="font-semibold">Obrigado pela sua resposta!</p>
                {nota !== null && <p className="text-sm text-muted-foreground">Sua nota: <span className="font-bold">{nota}/10</span></p>}
              </div>
            ) : (
              <>
                <div className="text-sm">
                  <p>Olá, <span className="font-semibold">{info.nome.split(" ")[0]}</span>!</p>
                  <p className="text-muted-foreground mt-1">
                    Como você avalia o atendimento da Secretaria de Ipojuca?<br/>
                    Protocolo <span className="font-mono">{info.protocolo}</span> · {info.encaminhamento}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Toque em uma nota de 0 a 10:</p>
                  <div className="grid grid-cols-6 gap-2">
                    {Array.from({ length: 11 }, (_, i) => i).map((n) => (
                      <Button
                        key={n}
                        variant={nota === n ? "default" : "outline"}
                        className={nota === n ? "bg-[#1A5276] hover:bg-[#1A5276]/90" : ""}
                        disabled={enviando}
                        onClick={() => enviar(n)}
                      >
                        {enviando && nota === n ? <Loader2 className="h-4 w-4 animate-spin" /> : n}
                      </Button>
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                    <span>Nada satisfeito</span>
                    <span>Muito satisfeito</span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}