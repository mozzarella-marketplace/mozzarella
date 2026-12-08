import { z } from "zod";

export const appearanceSchema = z.enum(["default", "dark"]);
export type Appearance = z.infer<typeof appearanceSchema>;
