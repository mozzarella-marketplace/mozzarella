import fundamentals from "./customers/fundamentals.json";
import conditions from "./customers/conditions.json";
import loops from "./customers/loops.json";
import arrays from "./customers/arrays.json";

export const customers = [
  ...fundamentals,
  ...conditions,
  ...loops,
  ...arrays,
].sort((first, second) => first.id.localeCompare(second.id));
