import { getMessages } from "@/lib/i18n/messages";

export const getRequestErrorMessage = (status: number, fallback: string) =>
  status === 401 ? getMessages().auth.sessionExpired : fallback;
