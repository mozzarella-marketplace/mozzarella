export const getCustomerSource = (
  source: string | readonly string[] | undefined,
) => {
  const value =
    typeof source === "string"
      ? source
      : source?.length === 1
        ? source[0]
        : undefined;
  return value === "home-office" ? "home-office" : undefined;
};
