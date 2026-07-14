import { useEffect, useState, useRef } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Database, Cloud, Zap, RefreshCw, CheckCircle2, AlertCircle, Wifi } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from "recharts";

type Sample = { t: string; db: number | null; auth: number | null; fn: number | null };

const MAX_SAMPLES = 30;

function statusFromLatency(ms: number | null): { label: string; color: string; icon: typeof CheckCircle2 } {
  if (ms === null) return { label: "Offline", color: "text-destructive", icon: AlertCircle };
  if (ms < 300) return { label: "Excelente", color: "text-green-600", icon: CheckCircle2 };
  if (ms < 800) return { label: "Bom", color: "text-yellow-600", icon: CheckCircle2 };
  if (ms < 2000) return { label: "Lento", color: "text-orange-600", icon: AlertCircle };
  return { label: "Crítico", color: "text-destructive", icon: AlertCircle };
}

async function pingDb(): Promise<number | null> {
  const start = performance.now();
  try {
    const { error } = await supabase.from("distritos").select("id", { count: "exact", head: true }).limit(1);
    if (error) return null;
    return Math.round(performance.now() - start);
  } catch {
    return null;
  }
}

async function pingAuth(): Promise<number | null> {
  const start = performance.now();
  try {
    const { error } = await supabase.auth.getSession();
    if (error) return null;
    return Math.round(performance.now() - start);
  } catch {
    return null;
  }
}

async function pingNetwork(): Promise<number | null> {
  const start = performance.now();
  try {
    const res = await fetch("/manifest.json", { cache: "no-store" });
    if (!res.ok) return null;
    return Math.round(performance.now() - start);
  } catch {
    return null;
  }
}

export default function Status() {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [current, setCurrent] = useState<{ db: number | null; auth: number | null; fn: number | null }>({
    db: null,
    auth: null,
    fn: null,
  });
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const timer = useRef<number | null>(null);

  const runChecks = async () => {
    const [db, auth, fn] = await Promise.all([pingDb(), pingAuth(), pingNetwork()]);
    setCurrent({ db, auth, fn });
    setSamples((prev) => {
      const next = [
        ...prev,
        {
          t: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          db,
          auth,
          fn,
        },
      ];
      return next.slice(-MAX_SAMPLES);
    });
    setLoading(false);
  };

  useEffect(() => {
    runChecks();
    timer.current = window.setInterval(runChecks, 10000);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      if (timer.current) clearInterval(timer.current);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const avg = (key: "db" | "auth" | "fn") => {
    const vals = samples.map((s) => s[key]).filter((v): v is number => typeof v === "number");
    if (!vals.length) return null;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  const uptime = (key: "db" | "auth" | "fn") => {
    if (!samples.length) return 100;
    const ok = samples.filter((s) => s[key] !== null).length;
    return Math.round((ok / samples.length) * 100);
  };

  const overall = current.db !== null && current.auth !== null && current.fn !== null && online;

  const cards = [
    { key: "db" as const, label: "Banco de Dados", icon: Database, value: current.db, desc: "Latência das consultas ao banco" },
    { key: "auth" as const, label: "Autenticação", icon: Cloud, value: current.auth, desc: "Resposta do serviço de login" },
    { key: "fn" as const, label: "Rede / CDN", icon: Zap, value: current.fn, desc: "Latência de assets estáticos" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="container flex-1 py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
              <Activity className="h-8 w-8 text-primary" />
              Status da Plataforma
            </h1>
            <p className="mt-1 text-muted-foreground">
              Monitoramento em tempo real do desempenho do HubConecta. Atualizado a cada 10 segundos.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={overall ? "default" : "destructive"} className="px-3 py-1.5 text-sm">
              {overall ? (
                <>
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Todos os sistemas operacionais
                </>
              ) : (
                <>
                  <AlertCircle className="mr-1.5 h-4 w-4" /> Degradação detectada
                </>
              )}
            </Badge>
            <Button variant="outline" size="sm" onClick={runChecks} disabled={loading}>
              <RefreshCw className={`mr-1.5 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="flex flex-wrap items-center gap-6 py-4">
            <div className="flex items-center gap-2">
              <Wifi className={`h-5 w-5 ${online ? "text-green-600" : "text-destructive"}`} />
              <span className="text-sm font-medium">Conexão: {online ? "Online" : "Offline"}</span>
            </div>
            <div className="text-sm text-muted-foreground">
              Amostras coletadas: <span className="font-medium text-foreground">{samples.length}/{MAX_SAMPLES}</span>
            </div>
            <div className="text-sm text-muted-foreground">
              Última verificação:{" "}
              <span className="font-medium text-foreground">
                {samples.length ? samples[samples.length - 1].t : "—"}
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          {cards.map(({ key, label, icon: Icon, value, desc }) => {
            const st = statusFromLatency(value);
            const StIcon = st.icon;
            return (
              <Card key={key}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-primary" />
                      <CardTitle className="text-base">{label}</CardTitle>
                    </div>
                    <StIcon className={`h-5 w-5 ${st.color}`} />
                  </div>
                  <CardDescription>{desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-3xl font-bold">{value !== null ? `${value}ms` : "—"}</div>
                      <div className={`text-sm font-medium ${st.color}`}>{st.label}</div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <div>Média: <span className="font-medium text-foreground">{avg(key) !== null ? `${avg(key)}ms` : "—"}</span></div>
                      <div>Uptime: <span className="font-medium text-foreground">{uptime(key)}%</span></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Latência (ms) — últimas {MAX_SAMPLES} verificações</CardTitle>
            <CardDescription>Tempo de resposta dos serviços ao longo do tempo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={samples}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="db" name="Banco" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="auth" name="Auth" stroke="hsl(var(--secondary))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="fn" name="Rede" stroke="#0E6655" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Tendência geral</CardTitle>
            <CardDescription>Visão combinada do desempenho</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={samples}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="db" stroke="hsl(var(--primary))" fill="url(#g1)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          As medições são feitas a partir do seu navegador e refletem também a qualidade da sua conexão.
        </p>
      </main>
      <Footer />
    </div>
  );
}