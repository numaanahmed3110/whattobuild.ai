"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/lib/types";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";

export function MessageList({
  messages,
  streamingText,
  isStreaming,
}: {
  messages: Message[];
  streamingText: string;
  isStreaming: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest content in view as messages arrive / stream.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streamingText, isStreaming]);

  return (
    <div className="scroll-area flex-1 overflow-y-auto px-4 py-5">
      <div className="mx-auto flex max-w-2xl flex-col gap-3">
        {messages.map((m) => (
          <MessageBubble key={m.id} role={m.role} content={m.content} />
        ))}

        {isStreaming &&
          (streamingText ? (
            <MessageBubble role="assistant" content={streamingText} />
          ) : (
            <TypingIndicator />
          ))}

        <div ref={endRef} />
      </div>
    </div>
  );
}
