import { z } from "zod";

export const checkInSchema = z.object({
  memberId: z.string().trim().min(1, "Socio no encontrado.").max(100),
});
