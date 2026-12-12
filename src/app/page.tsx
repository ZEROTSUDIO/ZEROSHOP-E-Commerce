export default function HomePage() {
  return (
    <main className="min-h-screen bg-paper-dim flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-paper border-2 border-ink shadow-[6px_6px_0_#0A090D]">
        <div className="bg-ink text-paper px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
          <span>ZEROSHOP // SCAFFOLD</span>
          <span className="text-lilac">NEXT.JS + SUPABASE</span>
        </div>

        <div className="p-8 space-y-5">
          <div className="inline-flex items-center gap-3">
            <span className="w-7 h-7 bg-violet border-2 border-ink inline-flex items-start p-1">
              <span className="w-1.5 h-1.5 rounded-full bg-paper border border-ink" />
            </span>
            <h1 className="font-display text-4xl tracking-wide uppercase">
              ZEROSHOP
            </h1>
          </div>

          <p className="text-ink-soft text-base leading-relaxed">
            Project scaffold is ready. Storefront pages, Admin Dashboard, and
            Supabase schema/seed will be implemented next according to{" "}
            <code className="font-mono text-xs bg-paper-dim border border-ink px-1.5 py-0.5 text-ink">
              PLAN.md
            </code>
            .
          </p>

          <div className="flex flex-wrap gap-2 pt-2 font-mono text-xs font-bold uppercase">
            <span className="bg-lilac text-ink border-2 border-ink px-3 py-1">
              7 Desktop Screens
            </span>
            <span className="bg-lilac text-ink border-2 border-ink px-3 py-1">
              3 Mobile Screens
            </span>
            <span className="bg-violet text-paper border-2 border-ink px-3 py-1">
              6 Admin Screens
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
