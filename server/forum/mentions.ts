export const mentionPattern = /@\[([^\]\r\n]{1,200})\]\(([1-9][0-9]{0,15})\)/g;

export function displayMentions(content: string) {
  return content.replace(mentionPattern, "@$1");
}
