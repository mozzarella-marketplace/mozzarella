import { apiRoutes, routes } from "@/consts/routes";

export const RETURN_TO_HEADER = "x-mozzarella-return-to";

const hasUnsafeCharacters = (value: string) =>
  Array.from(value).some(
    (character) =>
      character === "\\" ||
      character.charCodeAt(0) <= 32 ||
      character.charCodeAt(0) === 127,
  );

export const getReturnTo = (value: string | null | undefined): string => {
  if (!value?.startsWith("/") || value.startsWith("//")) {
    return routes.home;
  }

  if (hasUnsafeCharacters(value)) {
    return routes.home;
  }

  try {
    const url = new URL(value, "https://mozzarella.invalid");
    const pathname = decodeURIComponent(url.pathname);

    if (
      url.origin !== "https://mozzarella.invalid" ||
      /%2f/i.test(url.pathname) ||
      hasUnsafeCharacters(pathname) ||
      pathname.includes("%") ||
      pathname.startsWith("//") ||
      /^\/(?:login|api|_next)(?:\/|$)/i.test(pathname)
    ) {
      return routes.home;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return routes.home;
  }
};

const getReturnToQuery = (returnTo: string) => {
  const destination = getReturnTo(returnTo);
  return destination === routes.home
    ? ""
    : `?${new URLSearchParams({ returnTo: destination })}`;
};

export const getLoginUrl = (returnTo: string) =>
  `${routes.login}${getReturnToQuery(returnTo)}`;

export const getSessionUrl = (returnTo: string) =>
  `${apiRoutes.auth.session}${getReturnToQuery(returnTo)}`;
