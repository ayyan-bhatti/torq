import { cn } from "@/lib/utils";

/**
 * Generative dark/cinematic backdrop standing in for full-bleed automotive
 * photography (no photo assets are available in this build). Swap the
 * gradient layers for a hero <Image>/<video> once real photography exists.
 */
export function CinematicBackdrop({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 15% 0%, rgba(255,75,41,0.16) 0%, transparent 55%), radial-gradient(90% 70% at 100% 100%, rgba(255,75,41,0.10) 0%, transparent 60%), #08090a",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(80% 60% at 50% 20%, black, transparent)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background to-transparent" />
    </div>
  );
}
