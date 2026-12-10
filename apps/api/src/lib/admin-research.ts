export type ResearchSource = { title: string; url: string };

// Only provider-returned tool references are presented as sources.
export function parseResearchResponse(data: unknown): { answer: string; sources: ResearchSource[]; searched: boolean } {
  const payload = data as { outputs?: Array<{ type?: string; name?: string; content?: unknown }> };
  const outputs = Array.isArray(payload?.outputs) ? payload.outputs : [];
  const searched = outputs.some((item) => item.type === 'tool.execution' && item.name === 'web_search');
  const texts: string[] = [];
  const sources: ResearchSource[] = [];
  for (const item of outputs) {
    if (item.type !== 'message.output') continue;
    if (typeof item.content === 'string') { texts.push(item.content); continue; }
    if (!Array.isArray(item.content)) continue;
    for (const part of item.content as Array<{ type?: string; text?: string; title?: string; url?: string; tool?: string }>) {
      if (part.type === 'text' && typeof part.text === 'string') texts.push(part.text);
      if (part.type !== 'tool_reference' || part.tool !== 'web_search' || typeof part.url !== 'string') continue;
      try {
        const url = new URL(part.url);
        if (!['http:', 'https:'].includes(url.protocol) || sources.some((source) => source.url === url.href)) continue;
        sources.push({ title: part.title?.trim() || url.hostname, url: url.href });
      } catch { /* Ignore invalid provider references. */ }
    }
  }
  return { answer: texts.join('').trim(), sources, searched };
}
