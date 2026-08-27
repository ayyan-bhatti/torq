"use client";

import { useActionState } from "react";
import dynamic from "next/dynamic";
import { Input, Textarea, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { PageSpinner } from "@/components/ui/spinner";
import { createEventAction, type EventActionState } from "@/lib/actions/event-actions";

const LocationPicker = dynamic(() => import("@/components/events/location-picker").then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <PageSpinner />,
});

const initialState: EventActionState = {};

export function NewEventForm() {
  const [state, formAction] = useActionState(createEventAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required placeholder="Sunday Cars & Coffee" />
        <FieldError>{state.fieldErrors?.title}</FieldError>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={4} placeholder="What's the plan?" />
      </div>

      <div>
        <Label htmlFor="location">Location name</Label>
        <Input id="location" name="location" placeholder="Downtown Parking Garage, Austin TX" />
      </div>

      <div>
        <Label htmlFor="startTime">Date & time</Label>
        <Input id="startTime" name="startTime" type="datetime-local" required />
        <FieldError>{state.fieldErrors?.startTime}</FieldError>
      </div>

      <div>
        <Label>Map pin</Label>
        <LocationPicker />
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <SubmitButton size="lg" className="w-full" pendingText="Creating…">
        Create event
      </SubmitButton>
    </form>
  );
}
