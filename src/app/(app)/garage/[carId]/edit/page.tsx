import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CarForm } from "@/components/garage/car-form";
import { updateCarAction } from "@/lib/actions/car-actions";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Edit car" };

export default async function EditCarPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = await params;
  const user = await requireUser();

  const car = await prisma.car.findUnique({ where: { id: carId } });
  if (!car || car.userId !== user.id) notFound();

  const boundAction = updateCarAction.bind(null, carId);

  return (
    <div className="mx-auto max-w-lg px-5 py-10 md:py-14">
      <PageHeader label="Garage" title="Edit car" />
      <CarForm action={boundAction} defaultValues={car} submitLabel="Save changes" />
    </div>
  );
}
