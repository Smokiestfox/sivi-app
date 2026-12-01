import { mentionPattern } from "@/server/forum/mentions";

export default function MentionText({ content }: { content: string }) {
  const parts: React.ReactNode[] = [];
  let offset = 0;
  for (const match of content.matchAll(mentionPattern)) {
    parts.push(content.slice(offset, match.index));
    parts.push(<strong key={match.index} className="font-semibold text-[#187b5b]">@{match[1]}</strong>);
    offset = match.index + match[0].length;
  }
  parts.push(content.slice(offset));
  return <>{parts}</>;
}
