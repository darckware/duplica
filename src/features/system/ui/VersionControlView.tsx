import { useState } from "react";
import { CheckCircle2, Container, Database, GitCommitHorizontal, PackageCheck, RefreshCw, Tag } from "lucide-react";
import { Button } from "../../../shared/ui/button";
import { useSystemVersionQuery } from "../model/queries";
import { isNewVersionAvailable } from "./NewVersionBanner";

export function VersionControlView() {
  const versionQuery = useSystemVersionQuery(true);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<"idle" | "up-to-date" | "available">("idle");

  async function handleCheckUpdate() {
    setCheckingUpdate(true);
    try {
      const hasNew = await isNewVersionAvailable();
      setUpdateStatus(hasNew ? "available" : "up-to-date");
      await versionQuery.refetch();
    } finally {
      setCheckingUpdate(false);
    }
  }

  const data = versionQuery.data;
  const changelog = data?.changelog ?? [];

  return (
    <section className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="m-0 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-strong">
            <Tag size={14} />
            Controle de Versão · Padrão Darckware
          </p>
          <h1 className="m-0 mt-1 text-2xl font-bold text-text">Versão do Duplica & Histórico de Modificações</h1>
          <p className="m-0 mt-1 text-sm text-muted">
            Metadados de compilação, revisão de banco de dados e descrição completa de todas as modificações criadas em cada versão.
          </p>
        </div>

        <Button type="button" variant="soft" size="sm" onClick={() => void handleCheckUpdate()} disabled={checkingUpdate}>
          <RefreshCw size={15} className={checkingUpdate ? "animate-spin" : ""} />
          {checkingUpdate ? "Verificando…" : "Verificar atualização"}
        </Button>
      </div>

      {updateStatus === "available" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-violet-500/45 bg-surface px-4 py-3 text-sm">
          <span className="font-medium text-text">Há uma nova versão do Duplica disponível em produção.</span>
          <Button type="button" size="sm" onClick={() => window.location.reload()}>
            Recarregar agora
          </Button>
        </div>
      )}
      {updateStatus === "up-to-date" && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-border-soft bg-surface px-4 py-2.5 text-xs text-muted">
          <CheckCircle2 size={15} className="text-emerald-500" />
          <span>Você está utilizando a versão mais recente publicada{data ? ` (v${data.applicationVersion})` : ""}.</span>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border-soft bg-surface p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
              <PackageCheck size={14} /> Versão do App
            </div>
            <p className="m-0 mt-1.5 font-mono text-xl font-bold text-text">v{data.applicationVersion}</p>
          </div>
          <div className="rounded-lg border border-border-soft bg-surface p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
              <GitCommitHorizontal size={14} /> Commit Git
            </div>
            <p className="m-0 mt-1.5 truncate font-mono text-sm font-bold text-text">{data.gitSha}</p>
          </div>
          <div className="rounded-lg border border-border-soft bg-surface p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
              <Container size={14} /> Imagem Docker
            </div>
            <p className="m-0 mt-1.5 truncate font-mono text-sm font-bold text-text">duplica:{data.applicationVersion}</p>
          </div>
          <div className="rounded-lg border border-border-soft bg-surface p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
              <Database size={14} /> Revisão do Banco
            </div>
            <p className="m-0 mt-1.5 truncate font-mono text-sm font-bold text-text">{data.databaseRevision}</p>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border-soft bg-surface p-5">
        <h2 className="m-0 text-base font-bold text-text">Histórico de Versões e Modificações ({changelog.length})</h2>
        <p className="m-0 mt-0.5 text-xs text-muted">
          Registro oficial das modificações, correções e melhorias entregues em cada versão (`CHANGELOG.md`).
        </p>

        {changelog.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            {versionQuery.isLoading ? "Carregando histórico de versões…" : "Nenhum registro de changelog disponível."}
          </p>
        ) : (
          <div className="mt-5 space-y-5">
            {changelog.map((rel, idx) => (
              <div
                key={rel.version}
                className={`relative pl-5 ${idx !== changelog.length - 1 ? "border-l-2 border-border-soft pb-5" : ""}`}
              >
                <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-accent-strong bg-surface" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-surface-soft px-2 py-0.5 font-mono text-xs font-bold text-accent-strong">
                    v{rel.version}
                  </span>
                  {rel.date && <span className="font-mono text-xs text-muted">{rel.date}</span>}
                </div>
                <div className="mt-2.5 space-y-2">
                  {rel.sections.map((sec) => (
                    <div key={sec.title}>
                      <p className="m-0 text-xs font-bold uppercase tracking-wide text-muted">{sec.title}</p>
                      <ul className="m-0 mt-1 list-none space-y-1 p-0 text-xs text-text">
                        {sec.items.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-bold text-accent-strong">›</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
