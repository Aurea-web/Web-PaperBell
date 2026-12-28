export function NyeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="nye-stars absolute inset-0" />
      <div className="absolute -top-40 left-1/2 h-[30rem] w-[52rem] -translate-x-1/2 rounded-full bg-amber-300/10 blur-3xl" />
      <div className="absolute bottom-24 left-[12%] h-40 w-40 rounded-full bg-fuchsia-500/10 blur-3xl" />
      <div className="absolute right-[10%] top-24 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl" />
      <div className="nye-table absolute inset-x-0 bottom-0 h-64" />
      <div className="absolute bottom-36 left-1/2 flex -translate-x-1/2 items-end gap-3 opacity-90 sm:bottom-40">
        <div className="nye-glass -rotate-12" />
        <div className="nye-glass rotate-12" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#03040d] via-[#03040d]/80 to-transparent" />
    </div>
  );
}
