import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { NewEventForm } from "@/app/(app)/events/new/new-event-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-lg px-5 py-10 md:py-14">
      <PageHeader label="Events" title="Create an event" />
      <NewEventForm />
    </div>
  );
}
