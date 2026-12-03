import { MAX_CODE_VERSION_LENGTH } from "@/consts/conversation";
import { codeVersionFileSchema } from "./body";

const MAX_CODE_FILE_BYTES = MAX_CODE_VERSION_LENGTH * 4;

export const readUploadedCodeFile = async (file: File) => {
  if (file.size === 0) {
    throw new Error("Uploaded file is empty");
  }

  if (file.size > MAX_CODE_FILE_BYTES) {
    throw new Error("Uploaded file is too large");
  }

  const content = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(await file.arrayBuffer());

  return codeVersionFileSchema.parse({ name: file.name, content });
};
