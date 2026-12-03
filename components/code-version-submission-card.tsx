import type { FC, MouseEvent, Ref } from "react";
import { Code2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMessages } from "@/lib/i18n/messages";

type CodeVersionSubmissionCardProps = {
  buttonRef: Ref<HTMLButtonElement>;
  customerName: string;
  disabled: boolean;
  onOpen: (event: MouseEvent<HTMLButtonElement>) => void;
};

export const CodeVersionSubmissionCard: FC<CodeVersionSubmissionCardProps> = ({
  buttonRef,
  customerName,
  disabled,
  onOpen,
}) => {
  const messages = getMessages().conversation.version;

  return (
    <Card className="order-last w-full min-w-0 max-w-2xl flex-row flex-wrap items-center justify-between gap-control p-control content:!p-control lg:col-start-2 lg:order-none lg:row-start-2">
      <div className="flex min-w-0 items-center gap-control">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-secondary text-secondary-foreground">
          <Code2 aria-hidden className="size-5" />
        </span>
        <p className="text-body font-semibold">
          {messages.submissionPrompt(customerName)}
        </p>
      </div>
      <Button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={onOpen}
      >
        <Send aria-hidden className="size-4" />
        {messages.action}
      </Button>
    </Card>
  );
};
