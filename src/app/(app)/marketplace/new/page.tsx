import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { NewListingForm } from "@/app/(app)/marketplace/new/new-listing-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "New listing" };

export default async function NewListingPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-lg px-5 py-10 md:py-14">
      <PageHeader label="Marketplace" title="Sell something" />
      <NewListingForm />
    </div>
  );
}
