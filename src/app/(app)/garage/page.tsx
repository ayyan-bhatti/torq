import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Plus, Car as CarIcon, Pencil } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { DeleteCarButton } from "@/components/garage/delete-car-button";

export const metadata: Metadata = { title: "Garage" };

export default async function GaragePage() {
  const user = await requireUser();

  const cars = await prisma.car.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        label={`${cars.length} in the fleet`}
        title="Your garage"
        meta={
          <Link
            href="/garage/new"
            className="flex h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" /> Add car
          </Link>
        }
      />

      {cars.length === 0 ? (
        <EmptyState
          icon={CarIcon}
          title="No cars yet"
          description="Add your first car to start logging mods and posting builds."
          action={
            <Link href="/garage/new" className="inline-flex h-10 items-center rounded-full bg-accent px-4 text-sm font-medium text-accent-foreground">
              Add a car
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {cars.map((car) => (
            <div key={car.id} className="group relative overflow-hidden rounded-2xl border border-border bg-surface">
              <Link href={`/cars/${car.id}`} className="block">
                <div className="relative aspect-video bg-surface-elevated">
                  {car.coverImageUrl && (
                    <Image src={car.coverImageUrl} alt={`${car.make} ${car.model}`} fill className="object-cover" sizes="400px" />
                  )}
                </div>
                <div className="p-4">
                  <p className="font-display text-lg font-semibold">
                    {car.year} {car.make} {car.model}
                  </p>
                  {car.trim && <p className="text-sm text-muted">{car.trim}</p>}
                </div>
              </Link>
              <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                <Link
                  href={`/garage/${car.id}/edit`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
                  aria-label="Edit car"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Link>
                <DeleteCarButton carId={car.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
