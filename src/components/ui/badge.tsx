import { cn } from "@/lib/utils";

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "accent" | "success" | "outline" | "destructive";
  className?: string;
}) {
  const variants = {
    default: "bg-surface-elevated text-muted-foreground",
    accent: "bg-accent/15 text-accent",
    success: "bg-success/15 text-success",
    outline: "border border-border text-muted-foreground",
    destructive: "bg-destructive/15 text-destructive",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tracking-wide",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
