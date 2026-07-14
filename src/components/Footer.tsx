export function Footer() {
  return (
    <footer className="border-t bg-primary text-primary-foreground">
      <div className="container py-8 text-center">
        <p className="text-sm opacity-80">
          © {new Date().getFullYear()} HubConecta — Prefeitura Municipal de Ipojuca, Pernambuco
        </p>
        <p className="mt-1 text-xs opacity-60">
          Conectando pessoas a oportunidades reais
        </p>
      </div>
    </footer>
  );
}
