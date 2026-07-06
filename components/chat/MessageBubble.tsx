import type { Role } from "@/lib/types";

export function MessageBubble({
  role,
  content,
}: {
  role: Role;
  content: string;
}) {
  const isUser = role === "user";
  const paragraphs = content.split(/\n{2,}/).filter(Boolean);

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[85%] animate-fade-in rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed sm:max-w-[75%]",
          isUser
            ? "rounded-br-md bg-accent text-white"
            : "rounded-bl-md bg-surface text-fg ring-1 ring-border",
        ].join(" ")}
      >
        {paragraphs.length ? (
          paragraphs.map((p, i) => (
            <p key={i} className={i > 0 ? "mt-2" : undefined}>
              {p}
            </p>
          ))
        ) : (
          <p>{content}</p>
        )}
      </div>
    </div>
  );
}
