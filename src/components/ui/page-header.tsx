import { cn } from "@/lib/utils";

/**
 * The masthead every top-level page opens with: a small-caps eyebrow, a
 * display-size title, an optional right-aligned meta slot, and the hairline
 * rule that separates the header from the content beneath it.
 */
export function PageHeader({
  label,
  title,
  meta,
  children,
  className,
}: {
  label?: string;
  title: string;
  /** Right-aligned counter, date, or control group. */
  meta?: React.ReactNode;
  /** Rendered between the title row and the rule — search fields, filters. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-8", className)}>
      {label && <span className="label mb-3 block">{label}</span>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-headline font-semibold tracking-tight">{title}</h1>
        {meta}
      </div>

      {children}

      <div className="rule mt-6" />
    </header>
  );
}
