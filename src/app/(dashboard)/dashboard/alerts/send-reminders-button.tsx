"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, MessageCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
  sendOverdueReminders,
  type SendRemindersState,
} from "@/server/actions/notifications";

export type OverdueReminderSummary = {
  overdue: number;
  sendable: number;
  withoutPhone: number;
  alreadyNotified: number;
};

function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function ReminderForm({ summary }: { summary: OverdueReminderSummary }) {
  const [state, formAction, pending] = useActionState<
    SendRemindersState,
    FormData
  >(sendOverdueReminders, {});
  const blocked = summary.sendable === 0;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Enviar recordatorios de pago atrasado</DialogTitle>
        <DialogDescription>
          Se enviará un WhatsApp con el monto y los días de atraso a cada socio
          atrasado que tenga teléfono y no haya recibido ya un mensaje hoy.
        </DialogDescription>
      </DialogHeader>
      <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
        <li>Con teléfono: {plural(summary.sendable, "socio", "socios")}</li>
        <li>
          Ya notificados hoy: {plural(summary.alreadyNotified, "socio", "socios")}
        </li>
        <li>Sin teléfono: {plural(summary.withoutPhone, "socio", "socios")}</li>
      </ul>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="confirm"
          value="on"
          required
          className="mt-0.5 size-4 accent-primary"
        />
        Confirmo que debo enviar estos recordatorios ahora.
      </label>
      {state.error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertTitle>No se pudo enviar</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      {state.result ? (
        <Alert>
          <CheckCircle2 aria-hidden />
          <AlertTitle>Envío completado</AlertTitle>
          <AlertDescription>
            Enviados: {state.result.sent}. Con error: {state.result.failed}.
            Omitidos sin teléfono: {state.result.skippedNoPhone}. Ya notificados
            hoy: {state.result.skippedAlreadySent}.
          </AlertDescription>
        </Alert>
      ) : null}
      <DialogFooter>
        {state.result ? (
          <DialogClose
            render={<Button type="button">Cerrar</Button>}
          />
        ) : (
          <>
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={pending || blocked}>
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <MessageCircle data-icon="inline-start" />
              )}
              {pending ? "Enviando…" : "Enviar"}
            </Button>
          </>
        )}
      </DialogFooter>
      {blocked && !state.result ? (
        <p className="text-sm text-muted-foreground">
          No hay socios atrasados con teléfono pendientes de aviso.
        </p>
      ) : null}
    </form>
  );
}

export function SendRemindersButton({
  summary,
}: {
  summary: OverdueReminderSummary;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <MessageCircle data-icon="inline-start" />
            Enviar recordatorios
          </Button>
        }
      />
      <DialogContent>
        <ReminderForm summary={summary} />
      </DialogContent>
    </Dialog>
  );
}
