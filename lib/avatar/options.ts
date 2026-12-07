import {
  avatarAccessories,
  avatarBodies,
  avatarEyes,
  avatarMouths,
} from "@/consts/avatar";

const optionKeys = <T extends Record<string, unknown>>(catalog: T) =>
  Object.keys(catalog) as (keyof T & string)[];

export const avatarOptions = {
  body: optionKeys(avatarBodies),
  eyes: optionKeys(avatarEyes),
  mouth: optionKeys(avatarMouths),
  accessories: optionKeys(avatarAccessories),
};
