import React from 'react';

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#F1F5F4]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic text-[#C8D4D0]">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-[#1B2B26] px-1.5 py-0.5 font-mono text-[12px] text-emerald-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function splitTableCells(line: string): string[] {
  const cleaned = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return cleaned.split('|').map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function getColumnAlignments(line: string): Array<'left' | 'right' | 'center'> {
  return splitTableCells(line).map((cell) => {
    if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
    if (cell.endsWith(':')) return 'right';
    return 'left';
  });
}

function looksNumericCell(value: string): boolean {
  const clean = value.replace(/\*\*/g, '').replace(/,/g, '').trim();
  return /^-?\d+(\.\d+)?(\s?(tCO2e|kg|ton|kWh|L|%|ha|m3|km))?$/i.test(clean);
}

interface MarkdownRendererProps {
  content: string;
  compact?: boolean;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  compact = false,
}) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <div
          key={`code-${i}`}
          className="my-2.5 overflow-x-auto rounded-lg border border-white/10 bg-[#080E0C]"
        >
          {lang ? (
            <div className="border-b border-white/10 px-3 py-1.5 font-mono text-[11px] text-[#7D918A]">
              {lang}
            </div>
          ) : null}
          <pre className="p-3 font-mono text-[12px] leading-relaxed text-[#D5E1DD]">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableCells(trimmed);
      const alignments = getColumnAlignments(lines[i + 1]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableCells(lines[i]));
        i++;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-3 overflow-x-auto rounded-lg border border-white/10 bg-[#0E1714]"
        >
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-white/10 bg-[#14211D]">
                {headers.map((h, idx) => {
                  const align = alignments[idx] || 'left';
                  return (
                    <th
                      key={`th-${idx}`}
                      className={`whitespace-nowrap px-3 py-2 font-semibold text-[#C9D6D2] ${
                        align === 'right'
                          ? 'text-right'
                          : align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      }`}
                    >
                      {renderInline(h, `th-${i}-${idx}`)}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.map((row, rIdx) => (
                <tr
                  key={`tr-${rIdx}`}
                  className="transition-colors hover:bg-white/[0.025]"
                >
                  {headers.map((_, cIdx) => {
                    const cellVal = row[cIdx] ?? '';
                    const isRight =
                      alignments[cIdx] === 'right' || looksNumericCell(cellVal);
                    return (
                      <td
                        key={`td-${cIdx}`}
                        className={`px-3 py-2 align-top text-[#DCE5E2] ${
                          isRight
                            ? 'whitespace-nowrap text-right font-mono text-[12px] tabular-nums'
                            : ''
                        }`}
                      >
                        {renderInline(cellVal, `td-${i}-${rIdx}-${cIdx}`)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-3 border-white/10" />);
      i++;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClasses =
        level === 1
          ? compact
            ? 'mt-3 mb-1.5 text-[15px] font-semibold tracking-tight text-[#F3F7F6]'
            : 'mt-3 mb-2 text-[17px] font-semibold tracking-tight text-[#F3F7F6]'
          : level === 2
          ? 'mt-3 mb-1.5 text-[14px] font-semibold text-[#E9F1EE]'
          : 'mt-2.5 mb-1 text-[13px] font-semibold text-emerald-200';
      blocks.push(
        <div key={`h-${i}`} className={headingClasses}>
          {renderInline(text, `h-${i}`)}
        </div>
      );
      i++;
      continue;
    }

    // Blockquote (subtle box, no thick left bar)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <div
          key={`bq-${i}`}
          className="my-2.5 rounded-lg border border-white/10 bg-[#121D1A] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#C2CFCB]"
        >
          {renderInline(quoteLines.join(' '), `bq-${i}`)}
        </div>
      );
      continue;
    }

    // Unordered or checklist list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 text-[13px] leading-relaxed text-[#D8E2DF] list-disc marker:text-emerald-400/70">
          {items.map((item, idx) => {
            const checkMatch = item.match(/^\[([ xX])\]\s+(.*)$/);
            if (checkMatch) {
              const checked = checkMatch[1].toLowerCase() === 'x';
              return (
                <li key={`li-${idx}`} className="list-none -ml-4 flex items-start gap-2">
                  <span
                    className={`mt-1 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[10px] ${
                      checked
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/25 text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    {checked ? '✓' : ''}
                  </span>
                  <span>{renderInline(checkMatch[2], `li-${i}-${idx}`)}</span>
                </li>
              );
            }
            return <li key={`li-${idx}`}>{renderInline(item, `li-${i}-${idx}`)}</li>;
          })}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="my-2 list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-[#D8E2DF] marker:font-mono marker:text-emerald-300/80"
        >
          {items.map((item, idx) => (
            <li key={`oli-${idx}`}>{renderInline(item, `oli-${i}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p
        key={`p-${i}`}
        className={`my-1.5 leading-relaxed text-[#D8E2DF] ${
          compact ? 'text-[12.5px]' : 'text-[13.5px]'
        }`}
      >
        {renderInline(paraLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <div className="space-y-0.5 break-words">{blocks}</div>;
};
