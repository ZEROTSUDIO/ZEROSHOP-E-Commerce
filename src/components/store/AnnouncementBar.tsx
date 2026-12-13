export function AnnouncementBar() {
  return (
    <div className="w-full bg-obsidian text-paper border-b-2 border-ink px-4 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-widest">
      <span className="hidden sm:inline">
        FREE SHIPPING ON ORDERS OVER $50 · NEW DROP 01 AVAILABLE NOW
      </span>
      <span className="sm:hidden">
        FREE SHIPPING OVER $50 · DROP 01 LIVE
      </span>
    </div>
  );
}
