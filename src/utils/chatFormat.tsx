import type { ReactNode } from 'react';
import type { Message } from '../types/campus';

/**
 * Formats chat inline syntax: *bold*, _italic_, ~strike~, `code`, ```block```,
 * > quote, bullet lists, clickable URLs, and @mentions.
 */
export function renderFormattedChatText(text: string): ReactNode {
  if (!text) return null;

  // Handle fenced code blocks first
  const codeBlockParts = text.split(/```([\s\S]*?)```/g);
  return codeBlockParts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <pre
          key={`cb-${idx}`}
          className="my-1 rounded-lg bg-black/50 border border-white/[0.08] px-2.5 py-2 text-[11px] font-mono text-emerald-200 overflow-x-auto whitespace-pre-wrap"
        >
          {part.trim()}
        </pre>
      );
    }

    const lines = part.split('\n');
    return (
      <span key={`txt-${idx}`}>
        {lines.map((line, li) => {
          const isQuote = line.startsWith('> ');
          const isBullet = /^[-•*]\s+/.test(line);
          const cleanLine = isQuote
            ? line.slice(2)
            : isBullet
              ? line.replace(/^[-•*]\s+/, '')
              : line;

          const inlineContent = formatInlineTokens(cleanLine, `${idx}-${li}`);

          return (
            <span
              key={`ln-${idx}-${li}`}
              className={`block ${
                isQuote
                  ? 'border-l-2 border-emerald-500/60 pl-2 text-zinc-300 italic my-0.5'
                  : isBullet
                    ? 'pl-3 relative before:content-["•"] before:absolute before:left-0 before:text-emerald-400'
                    : ''
              }`}
            >
              {inlineContent}
            </span>
          );
        })}
      </span>
    );
  });
}

function formatInlineTokens(line: string, prefix: string): ReactNode[] {
  const tokenRegex =
    /(https?:\/\/[^\s]+|`[^`]+`|\*[^*]+\*|_[^_]+_|~[^~]+~|@[a-zA-Z0-9_.-]+)/g;
  const parts = line.split(tokenRegex);

  return parts.map((tok, i) => {
    const key = `${prefix}-${i}`;
    if (/^https?:\/\//.test(tok)) {
      return (
        <a
          key={key}
          href={tok}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-sky-400 underline underline-offset-2 hover:text-sky-300 break-all"
        >
          {tok}
        </a>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={key}
          className="px-1 py-0.5 rounded bg-black/45 font-mono text-[11px] text-amber-200"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <strong key={key} className="font-bold text-white">
          {tok.slice(1, -1)}
        </strong>
      );
    }
    if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
      return (
        <em key={key} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    if (tok.startsWith('~') && tok.endsWith('~') && tok.length > 2) {
      return (
        <del key={key} className="line-through opacity-75">
          {tok.slice(1, -1)}
        </del>
      );
    }
    if (tok.startsWith('@') && tok.length > 1) {
      return (
        <span
          key={key}
          className="px-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold"
        >
          {tok}
        </span>
      );
    }
    return <span key={key}>{tok}</span>;
  });
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s]+/g);
  return matches ?? [];
}

export function exportChatAsTxt(roomName: string, messages: Message[]): void {
  const lines = [
    `Campus Hub Chat Export — ${roomName}`,
    `Exported: ${new Date().toLocaleString()}`,
    '----------------------------------------',
    '',
    ...messages.map((m) => {
      const ts = new Date(m.createdAt).toLocaleString();
      const body = m.deletedForEveryone
        ? '[This message was deleted]'
        : m.attachment
          ? `[${m.attachment.type.toUpperCase()}] ${m.text || m.attachment.name || m.attachment.question || m.attachment.title || ''}`
          : m.text;
      return `[${ts}] ${m.senderName}: ${body}`;
    }),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${roomName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-chat.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadVcfCard(name: string, email: string): void {
  const vcf = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${name}`,
    `EMAIL:${email}`,
    'ORG:Campus Hub',
    'END:VCARD',
  ].join('\n');
  const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
