import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BuildLogForm } from "@/app/(app)/cars/[carId]/log/new/build-log-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Add build log entry" };

export default async function NewBuildLogEntryPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = await params;
  const user = await requireUser();

  const car = await prisma.car.findUnique({ where: { id: carId } });
  if (!car || car.userId !== user.id) notFound();

  return (
    <div className="mx-auto max-w-lg px-5 py-10 md:py-14">
      <PageHeader label={`${car.year} ${car.make} ${car.model}`} title="Log a mod" />
      <BuildLogForm carId={carId} />
    </div>
  );
}
