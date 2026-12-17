"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { OrganizationFormState } from "@/server/actions/organizations";

export function ContactForm({
  action,
  initial,
}: {
  action: (
    state: OrganizationFormState,
    formData: FormData,
  ) => Promise<OrganizationFormState>;
  initial: {
    contactName: string;
    contactEmail: string;
    contactPhone: string;
  };
}) {
  const [state, formAction, pending] = useActionState<
    OrganizationFormState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="contactName">Persona de contacto</FieldLabel>
          <Input
            id="contactName"
            name="contactName"
            minLength={2}
            maxLength={100}
            defaultValue={initial.contactName}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="contactEmail">Correo de contacto</FieldLabel>
          <Input
            id="contactEmail"
            name="contactEmail"
            type="email"
            maxLength={254}
            defaultValue={initial.contactEmail}
            required
          />
          <FieldDescription>
            Solo es el contacto del negocio ante la plataforma; no cambia el
            correo ni el acceso de los administradores del gimnasio.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="contactPhone">Teléfono (opcional)</FieldLabel>
          <Input
            id="contactPhone"
            name="contactPhone"
            maxLength={30}
            defaultValue={initial.contactPhone}
          />
        </Field>
      </FieldGroup>
      {state.error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      {state.success ? (
        <Alert>
          <CheckCircle2 aria-hidden />
          <AlertDescription>Contacto actualizado.</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <Save data-icon="inline-start" />
        )}
        {pending ? "Guardando…" : "Guardar contacto"}
      </Button>
    </form>
  );
}
