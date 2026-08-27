import Link from "next/link";
import { CinematicBackdrop } from "@/components/marketing/cinematic-backdrop";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden p-12 md:flex">
        <CinematicBackdrop />
        <Link href="/" className="relative font-display text-2xl font-bold tracking-tight">
          Tor<span className="text-accent">q</span>
        </Link>
        <div className="relative max-w-md">
          <p className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-foreground">
            Show off your build.
            <br />
            Log every mod.
            <br />
            Find your people.
          </p>
          <p className="mt-4 text-sm text-muted">
            The social platform built for car enthusiasts — JDM, muscle, EV, off-road, and everything between.
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 flex justify-center font-display text-2xl font-bold tracking-tight md:hidden">
            Tor<span className="text-accent">q</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
