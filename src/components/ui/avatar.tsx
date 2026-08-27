import Image from "next/image";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-28 w-28 text-3xl",
} as const;

export function Avatar({
  src,
  username,
  size = "md",
  className,
}: {
  src?: string | null;
  username: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const initial = username.charAt(0).toUpperCase();

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-elevated font-display font-semibold text-muted-foreground ring-1 ring-border",
        sizeClasses[size],
        className
      )}
    >
      {src ? (
        <Image src={src} alt={username} fill sizes="112px" className="object-cover" />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}
