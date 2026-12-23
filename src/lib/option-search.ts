/**
 * Matching for a searchable dropdown. Every word typed has to appear somewhere in the option's
 * text, in any order and ignoring case, so "sen dum" finds the Sens at Dum Dum and "00052" finds
 * student HKS-2026-00052. An empty search matches everything.
 */
export function optionMatcher(query: string): (text: string) => boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return () => true;
  return (text) => {
    const haystack = text.toLowerCase();
    return words.every((word) => haystack.includes(word));
  };
}
