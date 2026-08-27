"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveUser, requireActiveUserOrError } from "@/lib/auth";
import { createEventSchema } from "@/lib/validations/event";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

export interface EventActionState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createEventAction(_prev: EventActionState, formData: FormData): Promise<EventActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const { success } = await rateLimit({ key: `event-create:${user.id}`, ...RATE_LIMITS.postCreate });
  if (!success) return { error: "Too many events created. Try again later." };

  const lat = formData.get("lat");
  const lng = formData.get("lng");

  const parsed = createEventSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    location: formData.get("location"),
    startTime: formData.get("startTime"),
    lat: lat ? lat : undefined,
    lng: lng ? lng : undefined,
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const event = await prisma.event.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description || null,
      location: parsed.data.location || null,
      startTime: parsed.data.startTime,
      lat: parsed.data.lat ?? null,
      lng: parsed.data.lng ?? null,
      hostId: user.id,
    },
  });

  revalidatePath("/events");
  redirect(`/events/${event.id}`);
}

export async function rsvpEventAction(eventId: string) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `event-rsvp:${user.id}`, ...RATE_LIMITS.followAction });
  if (!success) throw new Error("Too many actions. Slow down.");

  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { hostId: true } });
  if (!event) throw new Error("Event not found.");

  await prisma.eventAttendee.upsert({
    where: { eventId_userId: { eventId, userId: user.id } },
    create: { eventId, userId: user.id },
    update: {},
  });

  await createNotification({ userId: event.hostId, actorId: user.id, type: "event_rsvp", eventId });

  revalidatePath(`/events/${eventId}`);
}

export async function cancelRsvpAction(eventId: string) {
  const user = await requireActiveUser();
  await prisma.eventAttendee.deleteMany({ where: { eventId, userId: user.id } });
  revalidatePath(`/events/${eventId}`);
}
