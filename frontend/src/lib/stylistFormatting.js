/**
 * Parses inline formatting (**bold**, *italic*) safely into typed tokens (never raw HTML).
 */
export function parseInlineTokens(line) {
  const source = String(line || '');
  const tokens = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: source.slice(lastIndex, match.index) });
    }
    const segment = match[0];
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      tokens.push({ type: 'bold', value: segment.slice(2, -2) });
    } else if (segment.startsWith('*') && segment.endsWith('*') && segment.length > 2) {
      tokens.push({ type: 'italic', value: segment.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', value: segment });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < source.length) {
    tokens.push({ type: 'text', value: source.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: 'text', value: source }];
}

/**
 * Parses multi-line styling responses into structured blocks (paragraphs, unordered/ordered lists)
 * without leaving raw markdown asterisks or requiring dangerouslySetInnerHTML.
 */
export function parseStylistBlocks(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let currentParagraph = [];
  let currentList = null;

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      blocks.push({
        type: 'paragraph',
        lines: currentParagraph.map((line) => parseInlineTokens(line)),
      });
      currentParagraph = [];
    }
  };

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      blocks.push(currentList);
      currentList = null;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(parseInlineTokens(bulletMatch[1]));
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(parseInlineTokens(orderedMatch[1]));
      continue;
    }

    flushList();
    // Strip heading hashes nicely if present
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      blocks.push({
        type: 'heading',
        tokens: parseInlineTokens(headingMatch[1]),
      });
    } else {
      currentParagraph.push(trimmed);
    }
  }

  flushParagraph();
  flushList();

  return blocks;
}

export function formatIndianRupee(amount) {
  const numeric = Number(amount || 0);
  return `₹${numeric.toLocaleString('en-IN')}`;
}
