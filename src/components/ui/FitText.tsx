"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Tekst w jednej linii, który zmniejsza czcionkę tylko o tyle, ile trzeba, żeby zmieścić się w dostępnej szerokości.
 * Element zajmuje całe wolne miejsce w rzędzie flex (flex-1); mierzona jest rzeczywista szerokość tekstu,
 * ponownie przy zmianie rozmiaru rodzica i po wczytaniu fontów.
 */
export function FitText({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      const avail = el.clientWidth;
      const need = el.scrollWidth;
      if (avail > 0 && need > avail) {
        const base = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = `${Math.floor(((base * avail) / need) * 10) / 10}px`;
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [children]);

  return (
    <span ref={ref} className={`block min-w-0 flex-1 overflow-hidden whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
