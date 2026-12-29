export function SkyDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="sky-stars absolute inset-0" />
      <div className="absolute -top-40 left-1/2 h-[30rem] w-[52rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute right-[8%] bottom-0 h-56 w-56 rounded-full bg-sky-400/10 blur-3xl" />
      <div className="absolute bottom-24 left-[10%] h-48 w-48 rounded-full bg-fuchsia-500/5 blur-3xl" />
    </div>
  );
}
