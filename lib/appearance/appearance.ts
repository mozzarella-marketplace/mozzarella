import { z } from "zod";

export const appearanceSchema = z.enum(["default", "dark", "system"]);
export type Appearance = z.infer<typeof appearanceSchema>;

export const requiresDarkModePurchase = (appearance: Appearance) =>
  appearance !== "default";

export const resolveAppearance = (
  appearance: Appearance,
  systemPrefersDark: boolean,
) =>
  appearance === "system"
    ? systemPrefersDark
      ? "dark"
      : "default"
    : appearance;
