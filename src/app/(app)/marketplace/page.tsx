import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, ShoppingBag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { LISTING_CATEGORIES } from "@/lib/validations/marketplace";
import { cn, formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Marketplace" };

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;

  const listings = await prisma.marketplaceListing.findMany({
    where: {
      AND: [
        category ? { category } : {},
        q ? { title: { contains: q, mode: "insensitive" } } : {},
      ],
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { username: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        label="Parts & builds"
        title="Marketplace"
        meta={
          <Link
            href="/marketplace/new"
            className="flex h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" /> Sell something
          </Link>
        }
      >
        <form className="mt-5" action="/marketplace">
          {category && <input type="hidden" name="category" value={category} />}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
            <Input name="q" defaultValue={q} placeholder="Search listings…" className="pl-10" />
          </div>
        </form>
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/marketplace"
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm font-medium",
            !category ? "border-accent bg-accent/15 text-accent" : "border-border text-muted hover:text-foreground"
          )}
        >
          All
        </Link>
        {LISTING_CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/marketplace?category=${encodeURIComponent(c)}`}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium",
              category === c ? "border-accent bg-accent/15 text-accent" : "border-border text-muted hover:text-foreground"
            )}
          >
            {c}
          </Link>
        ))}
      </div>

      {listings.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No listings found" description="Try a different search or category." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((listing) => (
            <Link
              key={listing.id}
              href={`/marketplace/${listing.id}`}
              className="group overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="relative aspect-square bg-surface-elevated">
                {listing.imageUrls[0] && (
                  <Image
                    src={listing.imageUrls[0]}
                    alt={listing.title}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                {listing.status === "sold" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <Badge>SOLD</Badge>
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-medium">{listing.title}</p>
                <p className="font-display font-semibold text-accent">{formatCurrency(listing.price.toString())}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
