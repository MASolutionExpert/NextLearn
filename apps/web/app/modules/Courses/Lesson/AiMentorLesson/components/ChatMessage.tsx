import { lazy, Suspense } from "react";

import type { ComponentProps } from "react";

const ChatMessageContent = lazy(() => import("./ChatMessageContent"));

export default function ChatMessage(props: ComponentProps<typeof ChatMessageContent>) {
  return (
    <Suspense fallback={<div aria-busy="true">{props.contentNode ?? props.content}</div>}>
      <ChatMessageContent {...props} />
    </Suspense>
  );
}
