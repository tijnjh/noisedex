export function inlineBoundaries(html: string) {
  const segment = /<div hidden id="S:(\d+)">/g;

  for (let match = segment.exec(html); match; match = segment.exec(html)) {
    const id = match[1];
    const contentStart = match.index + match[0].length;
    const contentEnd = closingDiv(html, contentStart);

    const marker = `<!--$?${id}--><div id="B:${id}">`;
    const fallbackStart = html.indexOf(marker);
    if (contentEnd === -1 || fallbackStart === -1 || fallbackStart > match.index) continue;

    const fallbackEnd = closingDiv(html, fallbackStart + marker.length);
    if (fallbackEnd === -1) continue;

    const reveal = html.slice(contentEnd).match(/^<\/div><script[^>]*>\$R[CL]\(\d+[^<]*<\/script>/);
    const segmentEnd = contentEnd + (reveal?.[0].length ?? "</div>".length);

    html =
      html.slice(0, fallbackStart) +
      `<!--$${id}-->${html.slice(contentStart, contentEnd)}` +
      html.slice(fallbackEnd + "</div>".length, match.index) +
      html.slice(segmentEnd);

    segment.lastIndex = fallbackStart;
  }

  return html;
}

function closingDiv(html: string, from: number) {
  const tag = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<div\b|<\/div>/gi;
  tag.lastIndex = from;
  let depth = 1;

  for (let match = tag.exec(html); match; match = tag.exec(html)) {
    if (match[0].startsWith("<div")) depth++;
    else if (match[0].startsWith("</div")) depth--;
    if (depth === 0) return match.index;
  }

  return -1;
}
