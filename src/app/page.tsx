import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Car, Users, Calendar, ShoppingBag, Wrench, Compass } from "lucide-react";
import { getAuthUser } from "@/lib/auth";
import { CinematicBackdrop } from "@/components/marketing/cinematic-backdrop";

const FEATURES = [
  {
    icon: Car,
    title: "Your Garage",
    description: "Log every car you own, every mod you've made, and every mile along the way.",
  },
  {
    icon: Wrench,
    title: "Build Logs",
    description: "A running timeline of your builds — parts, costs, mileage, and photos, in order.",
  },
  {
    icon: Users,
    title: "Communities",
    description: "JDM, muscle, EV, off-road — find the people who get exactly what you're building.",
  },
  {
    icon: Calendar,
    title: "Events",
    description: "Meets, cruises, and shows near you. RSVP and see who else is going.",
  },
  {
    icon: ShoppingBag,
    title: "Marketplace",
    description: "Buy and sell parts, wheels, and whole builds with people who know cars.",
  },
  {
    icon: Compass,
    title: "Explore",
    description: "A living feed of builds from the entire community, always fresh, always moving.",
  },
];

export default async function LandingPage() {
  const user = await getAuthUser();
  if (user) redirect("/feed");

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6">
        <span className="font-display text-xl font-bold tracking-tight">
          Tor<span className="text-accent">q</span>
        </span>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
          >
            Sign up
          </Link>
        </div>
      </header>

      <main>
      <section className="relative overflow-hidden px-6 pb-24 pt-16 md:pt-24">
        <CinematicBackdrop />
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-muted backdrop-blur">
            Built for car people
          </p>
          <h1 className="animate-fade-up font-display text-display font-semibold text-foreground">
            Show off your build.
            <br />
            <span className="text-accent">Log every mod.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-lg text-muted">
            Torq is the social platform for car enthusiasts — post your rides, track every build,
            and join a community built around what you drive.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-7 text-base font-semibold text-accent-foreground transition-transform hover:scale-[1.02] sm:w-auto"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explore"
              className="flex h-12 w-full items-center justify-center rounded-full border border-border px-7 text-base font-medium text-foreground transition-colors hover:bg-white/5 sm:w-auto"
            >
              Browse builds
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-28">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-border-strong hover:bg-surface-elevated"
            >
              <feature.icon className="mb-4 h-6 w-6 text-accent" strokeWidth={1.75} />
              <h2 className="mb-1.5 font-display text-lg font-semibold text-foreground">{feature.title}</h2>
              <p className="text-sm leading-relaxed text-muted">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>
      </main>

      <footer className="border-t border-border px-6 py-8 text-center text-xs text-muted">
        © {new Date().getFullYear()} Torq. Built for the drive.
      </footer>
    </div>
  );
}
