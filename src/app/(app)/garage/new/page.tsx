import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { CarForm } from "@/components/garage/car-form";
import { createCarAction } from "@/lib/actions/car-actions";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Add a car" };

export default async function NewCarPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-lg px-5 py-10 md:py-14">
      <PageHeader label="Garage" title="Add a car" />
      <CarForm action={createCarAction} submitLabel="Add to garage" />
    </div>
  );
}
