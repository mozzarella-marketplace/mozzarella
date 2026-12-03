import { ConversationRole } from "@/lib/generated/prisma/enums";
import { buildCodeVersionContext } from "@/lib/ai/customer-conversation-prompt";
import { codeVersionFilesSchema } from "@/lib/code-version/body";

type ConversationMessage = {
  id: string;
  role: ConversationRole;
  content: string;
  createdAt: Date;
};

type CodeVersion = {
  id: string;
  files: unknown;
  createdAt: Date;
};

export const buildConversationHistory = (
  messages: ConversationMessage[],
  codeVersions: CodeVersion[],
) => {
  const versionMessages = codeVersions.map((version) => ({
    id: version.id,
    role: ConversationRole.user,
    content: buildCodeVersionContext({
      ...version,
      files: codeVersionFilesSchema.parse(version.files),
    }),
    createdAt: version.createdAt,
  }));

  return [...messages, ...versionMessages]
    .sort(
      (left, right) =>
        left.createdAt.getTime() - right.createdAt.getTime() ||
        left.id.localeCompare(right.id),
    )
    .map(({ role, content }) => ({ role, content }));
};
