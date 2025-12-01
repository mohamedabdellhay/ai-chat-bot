import type { Message } from "./chat-interface";
import { cn } from "@/lib/utils";

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
}

export function ChatMessages({ messages, isLoading }: ChatMessagesProps) {
  return (
    <div className="flex-1 space-y-6 overflow-y-auto py-8">
      {messages.map((message) => (
        <div
          key={message.id}
          className={cn(
            "flex gap-4",
            message.role === "user" ? "justify-end" : "justify-start"
          )}
        >
          {message.role === "assistant" && (
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground">
              <ChatGPTIcon className="size-8 text-background rounded-full" />
            </div>
          )}
          <div
            className={cn(
              "max-w-[80%] rounded-2xl px-4 py-3",
              message.role === "user"
                ? "bg-secondary text-foreground"
                : "bg-transparent text-foreground"
            )}
          >
            <p className="whitespace-pre-wrap leading-relaxed">
              {message.content}
            </p>
          </div>
        </div>
      ))}
      {isLoading && (
        <div className="flex gap-4">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground">
            <ChatGPTIcon className="size-8 text-background rounded-full" />
          </div>
          <div className="flex items-center gap-1 py-3">
            <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
            <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
            <span className="size-2 animate-bounce rounded-full bg-muted-foreground" />
          </div>
        </div>
      )}
    </div>
  );
}

function ChatGPTIcon({ className }: { className?: string }) {
  return <img src="/icon.jpg" alt="" className={className} />;
}
