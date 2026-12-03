export type UserStorySaveStatus =
  | "idle"
  | "pending"
  | "saving"
  | "saved"
  | "error";

export const createUserStoryAutosave = ({
  initialContent,
  save,
  onStatusChange,
  delay,
}: {
  initialContent: string;
  save: (content: string) => Promise<void>;
  onStatusChange: (status: UserStorySaveStatus) => void;
  delay: number;
}) => {
  let content = initialContent;
  let savedContent = initialContent;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight = false;
  let due = false;
  let disposed = false;

  const notify = (status: UserStorySaveStatus) => {
    if (!disposed) {
      onStatusChange(status);
    }
  };

  const saveNext = async () => {
    if (inFlight || !due) {
      return;
    }

    due = false;
    if (content === savedContent) {
      notify(content ? "saved" : "idle");
      return;
    }

    const snapshot = content;
    inFlight = true;
    notify("saving");

    try {
      await save(snapshot);
      savedContent = snapshot;
    } catch {
      inFlight = false;
      if (content === snapshot) {
        notify("error");
        return;
      }
      if (due) {
        void saveNext();
      } else {
        notify("pending");
      }
      return;
    }

    inFlight = false;
    if (due) {
      void saveNext();
    } else if (timer) {
      notify("pending");
    } else {
      notify("saved");
    }
  };

  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    due = true;
    void saveNext();
  };

  return {
    update: (nextContent: string) => {
      content = nextContent;
      clearTimeout(timer);
      due = false;

      if (!inFlight && content === savedContent) {
        timer = undefined;
        notify(content ? "saved" : "idle");
        return;
      }

      notify("pending");
      timer = setTimeout(flush, delay);
    },
    retry: flush,
    dispose: () => {
      disposed = true;
      flush();
    },
  };
};
