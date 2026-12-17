"use client";

import { useActionState } from "react";
import { AlertCircle, Check, LogIn } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { registerAttendance, type CheckInState } from "@/server/actions/attendance";

export function CheckInButton({
  memberId,
  alreadyCheckedIn = false,
}: {
  memberId: string;
  alreadyCheckedIn?: boolean;
}) {
  const [state, formAction, pending] = useActionState<CheckInState, FormData>(
    registerAttendance,
    {},
  );

  if (alreadyCheckedIn && !state.success) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <Check data-icon="inline-start" className="size-4" aria-hidden />
        Ya registrada
      </span>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="memberId" value={memberId} />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={pending || Boolean(state.success)}
      >
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <LogIn data-icon="inline-start" />
        )}
        {pending ? "Registrando…" : state.success ? "Registrada" : "Registrar entrada"}
      </Button>
      {state.error ? (
        <Alert variant="destructive" className="py-2">
          <AlertCircle aria-hidden />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
    </form>
  );
}
