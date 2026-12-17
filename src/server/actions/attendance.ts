"use server";

import { revalidatePath } from "next/cache";

import { requireOrgSession } from "@/lib/session";
import { registerAttendanceForOrg } from "@/server/attendance/repository";
import { checkInSchema } from "@/server/attendance/validation";

export type CheckInState = { error?: string; success?: string };

export async function registerAttendance(
  _state: CheckInState,
  formData: FormData,
): Promise<CheckInState> {
  const session = await requireOrgSession();
  const parsed = checkInSchema.safeParse({
    memberId: formData.get("memberId"),
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Socio no encontrado." };

  const result = await registerAttendanceForOrg(
    session.user.organizationId,
    parsed.data.memberId,
  );

  if (result === "notFound")
    return { error: "Ese socio no existe o ya no está activo en tu gimnasio." };
  if (result === "duplicate")
    return { error: "Este socio ya registró una entrada hoy." };

  revalidatePath("/dashboard/attendance");
  return { success: "Entrada registrada." };
}
