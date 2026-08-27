import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NewPostForm } from "@/app/(app)/post/new/new-post-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage() {
  const user = await requireUser();

  const [cars, communities] = await Promise.all([
    prisma.car.findMany({
      where: { userId: user.id },
      select: { id: true, make: true, model: true, year: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.community.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-lg px-5 py-10 md:py-14">
      <PageHeader label="Compose" title="New post" />
      <NewPostForm cars={cars} communities={communities} />
    </div>
  );
}
