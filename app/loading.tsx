export default function Loading() {
  return (
    <div className="min-h-screen bg-background text-foreground" aria-busy="true" aria-live="polite">
      <aside
        className="fixed inset-y-0 left-0 hidden w-[256px] flex-col border-r border-[var(--sidebar-border)] bg-[var(--jt-nav)] p-4 lg:flex"
        aria-hidden="true"
      >
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/20 bg-white/10 font-heading text-sm font-bold text-[#5EEAD4]">
            J
          </span>
          <div>
            <div className="font-heading text-sm font-bold tracking-wider text-white">
              JITHUB<span className="text-[#2DD4BF]">-</span>TEQ
            </div>
            <div className="text-[10px] text-[var(--jt-nav-muted)]">Intelligent Business Mgt</div>
          </div>
        </div>
        <div className="mt-6 space-y-2.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-8 rounded-md bg-white/5" />
          ))}
        </div>
      </aside>

      <div className="lg:pl-[256px]">
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
          <div className="skeleton-line w-40" />
          <div className="skeleton-line w-28" />
        </header>

        <main className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 border-b border-border pb-5">
            <div className="skeleton-line w-32" />
            <div className="skeleton-line mt-3 h-7 w-64" />
            <div className="skeleton-line mt-2 w-80" />
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-[var(--jt-radius)] border border-border bg-card p-4 shadow-[var(--jt-shadow)]"
              >
                <div className="skeleton-line w-24" />
                <div className="skeleton-line mt-4 h-7 w-32" />
                <div className="skeleton-line mt-2 w-28" />
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-[var(--jt-radius)] border border-border bg-card p-5 lg:col-span-8">
              <div className="skeleton-line w-36" />
              <div className="skeleton-block mt-4" />
            </div>
            <div className="rounded-[var(--jt-radius)] border border-border bg-card p-5 lg:col-span-4">
              <div className="skeleton-line w-32" />
              <div className="skeleton-block mt-4" />
            </div>
          </div>
          <span className="sr-only">Loading your JITHUB-TEQ workspace…</span>
        </main>
      </div>
    </div>
  );
}
