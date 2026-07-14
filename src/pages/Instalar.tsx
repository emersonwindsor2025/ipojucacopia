import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Share, Plus, MoreVertical, Check } from "lucide-react";
import logoIpojuca from "@/assets/logo-ipojuca.png";

export default function Instalar() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isIPad, setIsIPad] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const screenSize = Math.min(window.innerWidth, window.innerHeight);
    const tabletLike = isTouch && screenSize >= 600;

    const ios = /iPad|iPhone|iPod/.test(ua) || (tabletLike && /Mac/.test(ua) && !/Chrome/.test(ua));
    const ipad = /iPad/.test(ua) || (tabletLike && /Mac/.test(ua) && !/Chrome/.test(ua));
    const android = /Android/.test(ua);

    setIsIOS(ios);
    setIsIPad(ipad);
    setIsAndroid(android);
    setIsTablet(ipad || (android && tabletLike));

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    window.addEventListener("appinstalled", () => setInstalled(true));

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferredPrompt(null);
  };

  const deviceLabel = isTablet ? "tablet" : "celular";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-primary p-6 text-primary-foreground">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="flex items-center justify-center gap-3">
          <img src={logoIpojuca} alt="Prefeitura de Ipojuca" className="h-12 w-auto" />
          <span className="text-2xl font-bold">
            Hub<span className="text-secondary">Conecta</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold">Instale o HubConecta</h1>
        <p className="text-sm opacity-80">
          Tenha acesso rapido as suas oportunidades direto da tela inicial do seu {deviceLabel}.
        </p>

        {installed ? (
          <Card className="border-none bg-accent/20">
            <CardContent className="flex flex-col items-center gap-3 p-6">
              <Check className="h-12 w-12 text-accent" />
              <p className="font-semibold text-foreground">App instalado com sucesso!</p>
              <Button asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
                <Link to="/candidato">Abrir HubConecta</Link>
              </Button>
            </CardContent>
          </Card>
        ) : deferredPrompt ? (
          <Button
            size="lg"
            onClick={handleInstall}
            className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
          >
            <Download className="mr-2 h-5 w-5" />
            Instalar agora
          </Button>
        ) : isIPad ? (
          <Card className="border-none bg-primary-foreground/10">
            <CardContent className="space-y-4 p-6 text-left">
              <p className="text-center font-semibold">Como instalar no iPad:</p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">1</div>
                  <p className="text-sm">
                    Toque no botao <Share className="inline h-4 w-4" /> <strong>Compartilhar</strong> na barra do Safari
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">2</div>
                  <p className="text-sm">
                    Role para baixo e toque em <Plus className="inline h-4 w-4" /> <strong>Adicionar a Tela de Inicio</strong>
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">3</div>
                  <p className="text-sm">Toque em <strong>Adicionar</strong> para confirmar</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : isIOS ? (
          <Card className="border-none bg-primary-foreground/10">
            <CardContent className="space-y-4 p-6 text-left">
              <p className="text-center font-semibold">Como instalar no iPhone:</p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">1</div>
                  <p className="text-sm">
                    Toque no botao <Share className="inline h-4 w-4" /> <strong>Compartilhar</strong> na barra do Safari
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">2</div>
                  <p className="text-sm">
                    Role para baixo e toque em <Plus className="inline h-4 w-4" /> <strong>Adicionar a Tela de Inicio</strong>
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">3</div>
                  <p className="text-sm">Toque em <strong>Adicionar</strong> para confirmar</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : isAndroid && isTablet ? (
          <Card className="border-none bg-primary-foreground/10">
            <CardContent className="space-y-4 p-6 text-left">
              <p className="text-center font-semibold">Como instalar no tablet Android:</p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">1</div>
                  <p className="text-sm">
                    Toque no menu <MoreVertical className="inline h-4 w-4" /> do Chrome (3 pontos, canto superior direito)
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">2</div>
                  <p className="text-sm">Toque em <strong>Adicionar a tela inicial</strong> ou <strong>Instalar app</strong></p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">3</div>
                  <p className="text-sm">Toque em <strong>Adicionar</strong> ou <strong>Instalar</strong> para confirmar</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : isAndroid ? (
          <Card className="border-none bg-primary-foreground/10">
            <CardContent className="space-y-4 p-6 text-left">
              <p className="text-center font-semibold">Como instalar no Android:</p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">1</div>
                  <p className="text-sm">
                    Toque no menu <MoreVertical className="inline h-4 w-4" /> do navegador (3 pontos)
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">2</div>
                  <p className="text-sm">Toque em <strong>Adicionar a tela inicial</strong></p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">3</div>
                  <p className="text-sm">Toque em <strong>Instalar</strong> para confirmar</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <p className="text-sm opacity-70">
            Abra esta pagina no navegador do seu celular ou tablet para instalar o app.
          </p>
        )}

        <Button variant="ghost" asChild className="text-primary-foreground/70 hover:text-primary-foreground">
          <Link to="/">← Voltar para o inicio</Link>
        </Button>
      </div>
    </div>
  );
}
