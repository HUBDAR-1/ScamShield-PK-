/**
 * MAHA AI - Advanced Streaming Markdown & Code Formatter
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatStreamingMarkdown(rawText, isStreaming = false) {
  if (!rawText) return '';

  let text = rawText;
  const codeBlocks = [];

  // 1. Extract closed code blocks ```lang\ncode```
  text = text.replace(/```([a-zA-Z0-9_\-\+]*)\n?([\s\S]*?)```/g, (match, lang, code) => {
    const placeholder = `___CODE_BLOCK_${codeBlocks.length}___`;
    const cleanLang = (lang || 'code').trim().toLowerCase();
    const cleanCode = code.replace(/\n$/, '');
    const encoded = encodeURIComponent(cleanCode);
    const escaped = escapeHtml(cleanCode);

    codeBlocks.push(`
      <div class="code-block-wrapper">
        <div class="code-block-header">
          <span class="code-lang-label">${cleanLang || 'code'}</span>
          <button type="button" class="copy-code-btn" data-code="${encoded}" title="Copy code">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
            <span>Copy code</span>
          </button>
        </div>
        <pre class="code-pre"><code class="language-${cleanLang}">${escaped}</code></pre>
      </div>
    `);
    return placeholder;
  });

  // 2. Extract unclosed code block during active streaming ```lang\ncode
  if (isStreaming) {
    const unclosedMatch = text.match(/```([a-zA-Z0-9_\-\+]*)\n?([\s\S]*)$/);
    if (unclosedMatch) {
      const placeholder = `___CODE_BLOCK_${codeBlocks.length}___`;
      const cleanLang = (unclosedMatch[1] || 'code').trim().toLowerCase();
      const cleanCode = unclosedMatch[2] || '';
      const encoded = encodeURIComponent(cleanCode);
      const escaped = escapeHtml(cleanCode);

      codeBlocks.push(`
        <div class="code-block-wrapper streaming-code-block">
          <div class="code-block-header">
            <span class="code-lang-label">${cleanLang || 'code'} (generating...)</span>
            <button type="button" class="copy-code-btn" data-code="${encoded}" title="Copy code">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
              <span>Copy code</span>
            </button>
          </div>
          <pre class="code-pre"><code class="language-${cleanLang}">${escaped}</code></pre>
        </div>
      `);
      text = text.slice(0, unclosedMatch.index) + placeholder;
    }
  }

  // 3. Inline code `code` (protect backticks)
  const inlineCodes = [];
  text = text.replace(/`([^`\n]+)`/g, (match, code) => {
    const placeholder = `___INLINE_CODE_${inlineCodes.length}___`;
    inlineCodes.push(`<code class="md-inline-code">${escapeHtml(code)}</code>`);
    return placeholder;
  });

  // 4. Headers
  text = text.replace(/^### (.*$)/gim, '<h4 class="md-h4">$1</h4>');
  text = text.replace(/^## (.*$)/gim, '<h3 class="md-h3">$1</h3>');
  text = text.replace(/^# (.*$)/gim, '<h2 class="md-h2">$1</h2>');

  // 4.5 Links & Dividers
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="md-link">$1</a>');
  text = text.replace(/^(?:---|\*\*\*|___)\s*$/gm, '<hr class="md-hr"/>');

  // 5. Blockquotes
  text = text.replace(/^\> (.*$)/gim, '<blockquote class="md-blockquote">$1</blockquote>');

  // 6. Bold & Italic
  text = text.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // 7. Unordered lists (- or *)
  text = text.replace(/^[\*\-] (.*$)/gim, '<li class="md-li">$1</li>');

  // 8. Ordered lists (1. or 2.)
  text = text.replace(/^(\d+)\. (.*$)/gim, '<li class="md-li-num">$2</li>');

  // Group contiguous <li> into <ul> or <ol>
  text = text.replace(/(<li class="md-li">[\s\S]*?<\/li>(\n|$))+/g, (match) => {
    return `<ul class="md-ul">${match.trim()}</ul>\n`;
  });
  text = text.replace(/(<li class="md-li-num">[\s\S]*?<\/li>(\n|$))+/g, (match) => {
    return `<ol class="md-ol">${match.trim()}</ol>\n`;
  });

  // 9. Tables
  text = text.replace(/((?:\|[^\n]+\|\n?)+)/g, (match) => {
    const rows = match.trim().split('\n').filter(r => r.includes('|'));
    if (rows.length < 2) return match;
    let html = '<div class="table-responsive"><table class="md-table">';
    rows.forEach((row, rIdx) => {
      // Check if it's separator row |---|---|
      if (/^\|[\s\-:]+\|\s*$/.test(row)) return;
      const cols = row.split('|').slice(1, -1);
      html += '<tr>';
      cols.forEach(col => {
        const tag = rIdx === 0 ? 'th' : 'td';
        html += `<${tag}>${col.trim()}</${tag}>`;
      });
      html += '</tr>';
    });
    html += '</table></div>';
    return html;
  });

  // 10. Paragraphs & Line Breaks
  // Split by double newlines into paragraphs, unless it's already an HTML block
  const paragraphs = text.split(/\n{2,}/);
  text = paragraphs.map(p => {
    p = p.trim();
    if (!p) return '';
    if (
      p.startsWith('<h') ||
      p.startsWith('<ul') ||
      p.startsWith('<ol') ||
      p.startsWith('<blockquote') ||
      p.startsWith('<div class="table-responsive"') ||
      p.startsWith('___CODE_BLOCK_')
    ) {
      return p;
    }
    // Single newlines inside normal paragraphs become <br/>
    return `<p class="md-p">${p.replace(/\n/g, '<br/>')}</p>`;
  }).filter(Boolean).join('\n');

  // 11. Restore inline code
  inlineCodes.forEach((ic, idx) => {
    text = text.replace(`___INLINE_CODE_${idx}___`, ic);
  });

  // 12. Restore code blocks
  codeBlocks.forEach((cb, idx) => {
    text = text.replace(`___CODE_BLOCK_${idx}___`, cb);
  });

  return text;
}
