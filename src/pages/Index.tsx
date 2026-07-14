import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import logoIpojuca from "@/assets/logo-ipojuca.png";
import {
  UserCheck,
  Handshake,
  BookOpen,
  GraduationCap,
  TrendingUp,
  Rocket,
  Factory,
  HardHat,
  Truck,
  Flame,
  Briefcase,
  UtensilsCrossed,
  ArrowRight,
  Phone,
  Building2,
  Users,
  BarChart3,
  MapPin,
} from "lucide-react";

function AnimatedCounter({ target }: { target: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!target) {
      setCount(0);
      return;
    }

    let start = 0;
    const duration = 1800;
    const step = Math.max(1, Math.ceil(target / (duration / 16)));
    const id = window.setInterval(() => {
      start += step;
      if (start >= target) {
        start = target;
        window.clearInterval(id);
      }
      setCount(start);
    }, 16);

    return () => window.clearInterval(id);
  }, [target]);

  return <span>{count.toLocaleString("pt-BR")}</span>;
}

export default function Index() {
  const { data: totalCandidatos = 0 } = useQuery({
    queryKey: ["total-candidatos-landing"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_candidatos_count");
      if (error) {
        console.error("Erro ao carregar total de candidatos", error.message ?? error);
        return 0;
      }
      return Number(data ?? 0);
    },
  });

  const features = [
    { icon: UserCheck, title: "Organiza seu perfil profissional", desc: "Criamos seu perfil digital completo com sua experiência, habilidades e objetivos. Você fica visível para as empresas certas." },
    { icon: Handshake, title: "Conecta com as empresas da região", desc: "A secretaria analisa seu perfil e conecta você com oportunidades reais em Ipojuca e no Complexo de Suape." },
    { icon: BookOpen, title: "Identifica o que você precisa aprender", desc: "Nossa inteligência artificial analisa seu perfil e aponta exatamente quais habilidades vão abrir mais portas para você." },
    { icon: GraduationCap, title: "Indica cursos gratuitos", desc: "Recomendamos cursos gratuitos do SENAI, SEBRAE, Escola Virtual GOV e outras instituições — no horário que você pode." },
    { icon: TrendingUp, title: "Acompanha seu desenvolvimento", desc: "Seu perfil evolui com você. Conforme você aprende, novas oportunidades aparecem automaticamente." },
    { icon: Rocket, title: "Apoia quem quer empreender", desc: "Se seu sonho é ter seu próprio negócio, a HubConecta também tem trilhas de empreendedorismo e conexão com o SEBRAE e o Banco do Nordeste." },
  ];

  const setores = [
    { icon: Factory, label: "Petroquímica e energia" },
    { icon: HardHat, label: "Construção civil e industrial" },
    { icon: Truck, label: "Logística e armazenagem" },
    { icon: Flame, label: "Soldagem e caldeiraria" },
    { icon: Briefcase, label: "Administrativo e financeiro" },
    { icon: UtensilsCrossed, label: "Hotelaria e turismo" },
  ];

  const stats = [
    { icon: Building2, value: "500+", label: "empresas no Complexo de Suape" },
    { icon: Users, value: "40 mil", label: "empregos diretos e indiretos na região" },
    { icon: BarChart3, value: "10º", label: "maior PIB de Pernambuco" },
    { icon: MapPin, value: "100 mil", label: "habitantes e crescendo" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <img src={logoIpojuca} alt="Prefeitura de Ipojuca" className="h-10 w-auto" />
            <span className="text-lg font-bold">
              Hub<span className="text-secondary">Conecta</span>
            </span>
          </div>
          <Button variant="outline" size="sm" asChild className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
            <Link to="/login">Entrar</Link>
          </Button>
        </div>

        <div className="container pb-16 pt-12 text-center md:pb-24 md:pt-20">
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight md:text-5xl">
            Ipojuca tem oportunidades.
            <br />
            Nós conectamos você a elas.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base opacity-90 md:text-lg">
            A plataforma oficial da Prefeitura de Ipojuca que organiza, desenvolve e conecta os trabalhadores da cidade às empresas que mais crescem na região.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Link to="/cadastro">Cadastrar meu perfil gratuitamente</Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
              <Link to="/ativar-conta">Já tenho cadastro</Link>
            </Button>
          </div>

          <div className="mt-10 text-sm opacity-75">
            <span className="text-2xl font-bold text-secondary">
              <AnimatedCounter target={totalCandidatos} />
            </span>{" "}
            profissionais cadastrados · Ipojuca, Pernambuco
          </div>
        </div>
      </section>

      <section className="bg-card py-16 md:py-20">
        <div className="container text-center">
          <h2 className="text-2xl font-bold text-foreground md:text-3xl">Ipojuca — onde o trabalho acontece</h2>
          <p className="mx-auto mt-4 max-w-3xl text-muted-foreground">
            Ipojuca é o município com maior crescimento industrial de Pernambuco. O Complexo Industrial Portuário de Suape, a 15 km do centro, é um dos maiores polos de geração de emprego do Nordeste — com mais de 500 empresas instaladas e 40 mil empregos diretos e indiretos.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((s) => (
              <Card key={s.label} className="border-border bg-card shadow-sm">
                <CardContent className="flex flex-col items-center p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <s.icon className="h-6 w-6 text-primary" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-foreground">{s.value}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-xl text-base font-medium text-foreground">
            Toda essa riqueza começa com pessoas preparadas.
            <br />
            <span className="text-secondary">É por isso que a Prefeitura criou a HubConecta.</span>
          </p>
        </div>
      </section>

      <section className="bg-muted py-16 md:py-20">
        <div className="container">
          <h2 className="text-center text-2xl font-bold text-foreground md:text-3xl">O que a HubConecta faz por você</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title} className="border-border bg-card shadow-sm">
                <CardContent className="p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-secondary/10">
                    <f.icon className="h-5 w-5 text-secondary" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-card py-16 md:py-20">
        <div className="container text-center">
          <h2 className="text-2xl font-bold text-foreground md:text-3xl">Os setores que mais crescem em Ipojuca</h2>
          <p className="mt-2 text-muted-foreground">Seu cadastro chega direto para as empresas destes setores</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            {setores.map((s) => (
              <div
                key={s.label}
                className="flex items-center gap-2 rounded-full border border-border bg-primary/5 px-5 py-3 text-sm font-medium text-foreground"
              >
                <s.icon className="h-5 w-5 text-primary" />
                {s.label}
              </div>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-lg text-muted-foreground">
            Não importa sua área — se você mora em Ipojuca e quer trabalhar, a HubConecta é o seu caminho.
          </p>
        </div>
      </section>

      <section className="bg-primary py-16 text-primary-foreground md:py-20">
        <div className="container text-center">
          <h2 className="text-2xl font-bold md:text-3xl">Simples assim</h2>
          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              { step: "1", title: "Você se cadastra", desc: "Preencha seu perfil gratuitamente. Leva menos de 5 minutos. Pode fazer pelo celular agora mesmo." },
              { step: "2", title: "A secretaria cuida do processo", desc: "Nossa equipe analisa seu perfil, identifica as melhores oportunidades e entra em contato pelo WhatsApp." },
              { step: "3", title: "Você evolui, aparecem novas portas", desc: "Mesmo que não haja uma vaga agora, você recebe orientação de desenvolvimento e fica pronto para quando surgir." },
            ].map((p) => (
              <div key={p.step} className="flex flex-col items-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-xl font-bold text-secondary-foreground">
                  {p.step}
                </div>
                <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 max-w-xs text-sm opacity-85">{p.desc}</p>
              </div>
            ))}
          </div>
          <Button size="lg" asChild className="mt-12 bg-secondary text-secondary-foreground hover:bg-secondary/90">
            <Link to="/cadastro">
              Quero me cadastrar agora <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <section className="bg-accent/10 py-16 md:py-20">
        <div className="container text-center">
          <h2 className="text-2xl font-bold text-foreground md:text-3xl">Você é empresa em Ipojuca?</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            Encontre os profissionais certos para o seu negócio. Nossa base conta com milhares de profissionais cadastrados, triados e prontos para oportunidades na região.
          </p>
          <div className="mx-auto mt-8 max-w-xl rounded-xl border border-border bg-card p-6 shadow-sm">
            <p className="text-base font-medium text-foreground">
              Cadastre sua empresa direto na plataforma
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Crie o perfil da sua empresa, publique vagas e acesse candidatos qualificados da região — gratuitamente.
            </p>
            <Button asChild size="lg" className="mt-4 bg-primary text-primary-foreground hover:bg-primary/90">
              <Link to="/cadastro-empresa">
                <Building2 className="mr-2 h-4 w-4" /> Cadastrar minha empresa
              </Link>
            </Button>
            <p className="mt-3 text-xs text-muted-foreground">
              Já possui acesso? <Link to="/login" className="font-medium text-primary underline hover:text-primary/80">Clique aqui para entrar</Link>.
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-primary py-10 text-primary-foreground">
        <div className="container">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <img src={logoIpojuca} alt="Prefeitura de Ipojuca" className="h-8 w-auto" />
                <span className="font-bold">Hub<span className="text-secondary">Conecta</span></span>
              </div>
              <p className="mt-2 text-xs opacity-70">
                Uma iniciativa da Prefeitura Municipal de Ipojuca · Secretaria de Desenvolvimento Econômico
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 text-sm md:items-center">
              <Link to="/cadastro" className="opacity-80 hover:opacity-100">Cadastrar</Link>
              <Link to="/ativar-conta" className="opacity-80 hover:opacity-100">Ativar conta</Link>
              <Link to="/cadastro-empresa" className="opacity-80 hover:opacity-100">Cadastrar empresa</Link>
              <a href="https://wa.me/5581999999999" className="opacity-80 hover:opacity-100">Contato</a>
            </div>
            <div className="text-sm md:text-right">
              <p className="flex items-center gap-2 md:justify-end">
                <Phone className="h-4 w-4" /> Dúvidas? Fale conosco pelo WhatsApp
              </p>
              <p className="mt-1 font-medium opacity-90">(81) 9 XXXX-XXXX</p>
            </div>
          </div>
          <div className="mt-8 border-t border-primary-foreground/20 pt-4 text-center text-xs opacity-60">
            © 2026 HubConecta · Todos os direitos reservados
          </div>
        </div>
      </footer>
    </div>
  );
}
