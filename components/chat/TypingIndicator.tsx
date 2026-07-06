export function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-surface px-4 py-3 ring-1 ring-border">
        <span className="h-2 w-2 animate-blink rounded-full bg-muted [animation-delay:0ms]" />
        <span className="h-2 w-2 animate-blink rounded-full bg-muted [animation-delay:200ms]" />
        <span className="h-2 w-2 animate-blink rounded-full bg-muted [animation-delay:400ms]" />
      </div>
    </div>
  );
}
