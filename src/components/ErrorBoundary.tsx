import React from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

type Props = { children: React.ReactNode; onReset?: () => void; fallbackTitle?: string };
type State = { error: Error | null };

/**
 * ErrorBoundary local: evita que um erro dentro de um diálogo/tela derrube
 * a aplicação inteira (página em branco). Mostra a mensagem do erro e
 * um botão para tentar novamente.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary capturou:", error, info);
  }

  reset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.error) {
      return (
        <div className="p-6 space-y-3 text-sm">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            <strong>{this.props.fallbackTitle || "Algo deu errado nesta tela"}</strong>
          </div>
          <p className="text-muted-foreground break-words">
            {this.state.error.message || "Erro inesperado."}
          </p>
          <Button size="sm" variant="outline" onClick={this.reset}>Tentar novamente</Button>
        </div>
      );
    }
    return this.props.children as any;
  }
}