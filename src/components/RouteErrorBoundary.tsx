import { Component, type ReactNode } from "react";

const RELOAD_KEY = "portfolio-chunk-reload";

/**
 * After a new deploy, a tab opened on the previous one still asks for the old
 * JavaScript files of each page, which no longer exist. Without a boundary the
 * failed import unmounts the whole app and leaves a blank screen.
 *
 * A failed page load triggers one automatic reload (that fetches the new
 * deploy). If loading fails again, a friendly screen offers to retry.
 */
export const isChunkLoadError = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|Importing a module script failed|Failed to fetch|Loading chunk|ChunkLoadError/i.test(
    `${error.name} ${error.message}`
  );

type State = { failed: boolean };

export class RouteErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    window.clearTimeout(this.settled);
    if (!isChunkLoadError(error)) return;
    let alreadyTried = false;
    try {
      alreadyTried = sessionStorage.getItem(RELOAD_KEY) === "1";
      sessionStorage.setItem(RELOAD_KEY, "1");
    } catch {
      alreadyTried = true; // without storage we cannot guard against a reload loop
    }
    if (!alreadyTried) window.location.reload();
  }

  private settled = 0;

  componentDidMount() {
    // The boundary mounts before the lazy page has finished downloading, so clearing the guard
    // right away would let a broken deploy reload forever. Clear it only after the page has
    // been up for a while without failing.
    this.settled = window.setTimeout(() => {
      try {
        sessionStorage.removeItem(RELOAD_KEY);
      } catch {
        // ignore
      }
    }, 10_000);
  }

  componentWillUnmount() {
    window.clearTimeout(this.settled);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-[100svh] flex flex-col items-center justify-center text-center px-6 bg-background text-foreground">
        <h1 className="font-display text-2xl md:text-4xl font-semibold mb-3">Não foi possível carregar esta página</h1>
        <p className="text-muted-foreground max-w-md mb-8">
          O site pode ter acabado de ser atualizado ou a conexão caiu por um instante. Tente de novo.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            onClick={() => window.location.reload()}
            className="px-7 py-3.5 bg-foreground text-background text-sm font-medium"
          >
            Recarregar
          </button>
          <a href="/" className="px-7 py-3.5 border border-border text-sm font-medium">
            Voltar ao início
          </a>
        </div>
      </main>
    );
  }
}
