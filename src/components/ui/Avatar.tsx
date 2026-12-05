/** `thin` – cienka czarna obwódka ze złotą otoczką zamiast ramki frame-xs (np. małe awatary w tabeli grupy). */
export function Avatar({ src, name, size = 32, className = "", thin = false }: { src?: string | null; name: string; size?: number; className?: string; thin?: boolean }) {
  const border = thin ? "rounded-sm border border-black shadow-[0_0_0_1px_var(--gold-dark)]" : "frame-xs";
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 ${border} ${className}`}
      />
    );
  }
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      className={`flex shrink-0 items-center justify-center ${border} bg-[linear-gradient(160deg,var(--crimson),#2a0a10)] font-display font-bold text-gold-light ${className}`}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
