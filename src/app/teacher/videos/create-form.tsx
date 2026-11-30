"use client";

import { useActionState } from "react";
import { Loader2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createVideoAction, type VideoResult } from "./actions";

export function CreateVideoForm({ documents }: { documents: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState<VideoResult, FormData>(createVideoAction, {});
  return (
    <form action={action} className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {documents.length > 1 ? (
          <label className="flex-1 text-sm">
            <span className="mb-1 block font-medium">Hujjat</span>
            <select name="documentId" className="h-9 w-full rounded-lg border bg-background px-2 text-sm">
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <input type="hidden" name="documentId" value={documents[0]?.id ?? ""} />
        )}
        <label className="text-sm sm:w-48">
          <span className="mb-1 block font-medium">Modda raqami</span>
          <input
            name="number"
            required
            placeholder="masalan, 12"
            className="h-9 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Video className="size-4" />}
          Video yaratish
        </Button>
      </div>
      {pending && (
        <p className="mt-3 text-sm text-muted-foreground">
          AI moddani o&apos;qib dialog yozmoqda va ovozlar tayyorlanmoqda. Bu 1-2 daqiqa olishi mumkin, sahifani yopmang.
        </p>
      )}
      {state.error && <p className="mt-3 text-sm text-destructive">{state.error}</p>}
      {state.ok && <p className="mt-3 text-sm text-emerald-600">{state.message}</p>}
    </form>
  );
}
