import { Activity, Database, Server, ShieldAlert } from "lucide-react";

interface HealthStatus {
  status: string;
  service: string;
  database?: string;
  timestamp?: string;
}

async function fetchHealth(url: string, fallbackService: string): Promise<HealthStatus> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return { status: "error", service: fallbackService };
    }
    return (await res.json()) as HealthStatus;
  } catch {
    return { status: "unreachable", service: fallbackService };
  }
}

export default async function HomePage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000";
  const quantUrl = process.env.QUANT_SERVICE_URL ?? "http://127.0.0.1:8000";

  const [apiHealth, quantHealth] = await Promise.all([
    fetchHealth(`${apiUrl}/health`, "api"),
    fetchHealth(`${quantUrl}/health`, "quant-service"),
  ]);

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-12">
      <div className="mb-8 flex items-center justify-between border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Phase 1 Foundation
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-50">
            DeFi Trading Lab
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Paper-trading simulator, portfolio accounting, and quantitative analytics platform.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5" />
          SIMULATED ENVIRONMENT
        </span>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-300">Frontend (Next.js)</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 text-lg font-semibold text-emerald-400">online</p>
          <p className="mt-1 text-xs text-zinc-500">Port 3000</p>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-300">Node.js API + DB</span>
            <Database className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            className={`mt-3 text-lg font-semibold ${
              apiHealth.status === "ok" ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {apiHealth.status}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            PostgreSQL: {apiHealth.database ?? "unknown"}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-300">Python Quant Service</span>
            <Server className="h-4 w-4 text-zinc-400" />
          </div>
          <p
            className={`mt-3 text-lg font-semibold ${
              quantHealth.status === "ok" ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {quantHealth.status}
          </p>
          <p className="mt-1 text-xs text-zinc-500">FastAPI (Port 8000)</p>
        </div>
      </section>
    </main>
  );
}
