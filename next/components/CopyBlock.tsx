'use client';

import { useState } from 'react';

/** A block of text with one Copy button, for pasting into Claude. */
export default function CopyBlock({ text, label = 'Copy the instructions' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="kit-copy">
      <button type="button" className="lib-copy" onClick={copy}>{copied ? 'Copied' : label}</button>
      <pre className="kit-pre">{text}</pre>
      <button type="button" className="lib-copy" onClick={copy}>{copied ? 'Copied' : label}</button>
    </div>
  );
}
