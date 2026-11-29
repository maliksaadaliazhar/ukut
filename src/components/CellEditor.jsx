import { useState, useRef, useCallback } from 'react';
import { Save, X, ClipboardPaste } from 'lucide-react';
import TurndownService from 'turndown';
import Button from './ui/Button';

// Configure turndown once — tuned for chatbot HTML output
const turndown = new TurndownService({
    headingStyle: 'atx',       // # H1, ## H2, etc.
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',  // ```code``` blocks
    fence: '```',
    emDelimiter: '_',
    strongDelimiter: '**',
    linkStyle: 'inlined',
});

// Preserve <br> tags as newlines (chatbots use them in lists)
turndown.addRule('lineBreak', {
    filter: 'br',
    replacement: () => '\n',
});

// Handle <pre><code> blocks — extract language from class if present
turndown.addRule('fencedCodeBlock', {
    filter: (node) =>
        node.nodeName === 'PRE' && node.firstChild && node.firstChild.nodeName === 'CODE',
    replacement: (content, node) => {
        const codeNode = node.firstChild;
        const classAttr = codeNode.getAttribute('class') || '';
        const langMatch = classAttr.match(/language-(\S+)/);
        const lang = langMatch ? langMatch[1] : '';
        // unescape markdown that turndown escapes inside code blocks
        const code = codeNode.textContent || '';
        return `\n\`\`\`${lang}\n${code}\n\`\`\`\n`;
    },
});

// Explicitly force any <code> NOT inside <pre> to always be inline backtick code.
// This prevents chatbot HTML like <code>C</code> or <code>gamma</code> from
// accidentally being converted to fenced blocks by other rules or heuristics.
turndown.addRule('inlineCode', {
    filter: (node) => node.nodeName === 'CODE' && node.parentNode?.nodeName !== 'PRE',
    replacement: (content) => {
        // Strip any internal backticks to avoid breaking the markdown syntax
        const safe = content.replace(/`/g, "'");
        return `\`${safe}\``;
    },
});

// Strikethrough (<del>, <s>, <strike>) -> ~~text~~
turndown.addRule('strikethrough', {
    filter: ['del', 's', 'strike'],
    replacement: (content) => `~~${content}~~`,
});

// Convert HTML <table> elements to GFM Markdown tables.
// Core turndown omits table support, which otherwise unwraps cells onto separate lines.
function getAlignmentSeparator(cell) {
    const align = (cell.getAttribute('align') || cell.style?.textAlign || '').toLowerCase();
    if (align === 'center') return ':---:';
    if (align === 'right') return '---:';
    if (align === 'left') return ':---';
    return '---';
}

function isDirectTableRow(tr, tableNode) {
    let parent = tr.parentNode;
    while (parent && parent !== tableNode) {
        if (parent.nodeName === 'TABLE') return false;
        parent = parent.parentNode;
    }
    return parent === tableNode;
}

turndown.addRule('gfmTable', {
    filter: 'table',
    replacement: (content, node) => {
        const rowNodes = Array.from(node.querySelectorAll('tr')).filter((tr) =>
            isDirectTableRow(tr, node)
        );
        if (rowNodes.length === 0) return '';

        const rows = rowNodes
            .map((tr) =>
                Array.from(tr.children).filter(
                    (el) => el.nodeName === 'TD' || el.nodeName === 'TH'
                )
            )
            .filter((cells) => cells.length > 0);

        if (rows.length === 0) return '';

        const colCount = Math.max(...rows.map((cells) => cells.length));
        const formatRow = (cells) => {
            const formatted = [];
            for (let i = 0; i < colCount; i++) {
                const cell = cells[i];
                if (!cell) {
                    formatted.push('');
                    continue;
                }
                const cellMd = turndown
                    .turndown(cell.innerHTML)
                    .replace(/\s*\r?\n+\s*/g, ' ')
                    .replace(/(?<!\\)\|/g, '\\|')
                    .trim();
                formatted.push(cellMd);
            }
            return `| ${formatted.join(' | ')} |`;
        };

        const headerCells = rows[0];
        const headerLine = formatRow(headerCells);
        const separatorLine = `| ${Array.from({ length: colCount }, (_, i) =>
            headerCells[i] ? getAlignmentSeparator(headerCells[i]) : '---'
        ).join(' | ')} |`;
        const bodyLines = rows.slice(1).map(formatRow);

        return `\n\n${[headerLine, separatorLine, ...bodyLines].join('\n')}\n\n`;
    },
});

// Protect math delimiters inside plain text nodes from Turndown's markdown escaping (\ -> \\, _ -> \_)
const originalEscape = turndown.escape.bind(turndown);
const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|(?<!\\)\$(?!\s)(?:\\.|[^$\n])+?(?<!\s)\$)/g;

function formatMathToken(token, fullTextTrimmed) {
    if (token.startsWith('\\[') && token.endsWith('\\]')) {
        const inner = token.slice(2, -2).trim();
        return `\n$$\n${inner}\n$$\n`;
    }
    if (token.startsWith('\\(') && token.endsWith('\\)')) {
        const inner = token.slice(2, -2).trim();
        return `$${inner}$`;
    }
    if (token.startsWith('$$') && token.endsWith('$$') && token.length >= 4) {
        const inner = token.slice(2, -2).trim();
        // remark-math v6 only treats $$...$$ as display math when delimiters are on their own lines
        if (inner.includes('\n') || fullTextTrimmed === token.trim()) {
            return `\n$$\n${inner}\n$$\n`;
        }
        return `$$${inner}$$`;
    }
    return token;
}

turndown.escape = (str) => {
    if (!str || (!str.includes('$') && !str.includes('\\(') && !str.includes('\\['))) {
        return originalEscape(str);
    }
    const trimmed = str.trim();
    let result = '';
    let lastIndex = 0;
    MATH_TOKEN_RE.lastIndex = 0;
    let match;
    while ((match = MATH_TOKEN_RE.exec(str)) !== null) {
        if (match.index > lastIndex) {
            result += originalEscape(str.slice(lastIndex, match.index));
        }
        result += formatMathToken(match[0], trimmed);
        lastIndex = match.index + match[0].length;
    }
    if (lastIndex < str.length) {
        result += originalEscape(str.slice(lastIndex));
    }
    return result;
};

// Extract raw TeX from rendered KaTeX / MathML / data-math DOM nodes
function extractTexFromNode(node) {
    const dataMath = node.getAttribute?.('data-math') || node.getAttribute?.('data-latex');
    if (dataMath) return dataMath.trim();
    const annotation = node.querySelector?.(
        'annotation[encoding="application/x-tex"], annotation[encoding="application/x-latex"], annotation'
    );
    if (annotation?.textContent) return annotation.textContent.trim();
    return null;
}

// Drop duplicate visual-only KaTeX / MathJax spans so rendered equations aren't duplicated
turndown.addRule('katexVisualOnly', {
    filter: (node) =>
        node.classList?.contains('katex-html') ||
        node.classList?.contains('MathJax_Preview'),
    replacement: () => '',
});

// Display math containers (.katex-display, .math-display, .math-block, <math display="block">)
turndown.addRule('displayMath', {
    filter: (node) => {
        if (
            node.classList?.contains('katex-display') ||
            node.classList?.contains('math-display') ||
            node.classList?.contains('math-block') ||
            (node.nodeName === 'MATH' && node.getAttribute?.('display') === 'block')
        ) {
            return Boolean(extractTexFromNode(node));
        }
        return false;
    },
    replacement: (content, node) => {
        const tex = extractTexFromNode(node);
        return tex ? `\n\n$$\n${tex}\n$$\n\n` : '';
    },
});

// Inline math containers (.katex, .math-inline, [data-math], <math>)
turndown.addRule('inlineMath', {
    filter: (node) => {
        let p = node.parentNode;
        while (p) {
            if (
                p.classList?.contains('katex-display') ||
                p.classList?.contains('math-display') ||
                p.classList?.contains('math-block')
            ) {
                return false;
            }
            p = p.parentNode;
        }
        if (
            node.classList?.contains('katex') ||
            node.classList?.contains('math-inline') ||
            node.hasAttribute?.('data-math') ||
            node.hasAttribute?.('data-latex') ||
            node.nodeName === 'MATH'
        ) {
            return Boolean(extractTexFromNode(node));
        }
        return false;
    },
    replacement: (content, node) => {
        const tex = extractTexFromNode(node);
        return tex ? `$${tex}$` : '';
    },
});

// Merge <br>-separated math lines inside blocks so multi-line $$...$$ or \[...\] stay unescaped
function prepareHtmlForTurndown(html) {
    if (typeof DOMParser === 'undefined') return html;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const brs = Array.from(doc.body.querySelectorAll('br'));
    for (const br of brs) {
        if (br.closest('pre, code')) continue;
        br.replaceWith(doc.createTextNode('\n'));
    }
    doc.body.normalize();
    return doc.body;
}

// Convert \[...\], \(...\), and standalone single-line $$...$$ in plain-text AI Copy-button pastes (outside code)
function normalizePlainTextMath(text) {
    if (!text || (!text.includes('\\(') && !text.includes('\\[') && !text.includes('$$'))) return text;
    const CODE_OR_MATH_RE = /(```[\s\S]*?```|`[^`\n]+`|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|^[ \t]*\$\$[^\n]+?\$\$[ \t]*$)/gm;
    return text.replace(CODE_OR_MATH_RE, (token) => {
        if (token.startsWith('`')) return token;
        if (token.startsWith('\\[')) return `\n$$\n${token.slice(2, -2).trim()}\n$$\n`;
        if (token.startsWith('\\(')) return `$${token.slice(2, -2).trim()}$`;
        const trimmed = token.trim();
        if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
            const inner = trimmed.slice(2, -2).trim();
            if (inner && !inner.includes('$$')) return `\n$$\n${inner}\n$$\n`;
        }
        return token;
    });
}

export default function CellEditor({ cell, onSave, onCancel }) {
    const [content, setContent] = useState(cell.content || '');
    const [pasteMode, setPasteMode] = useState(null); // null | 'converted' | 'plain'
    const textareaRef = useRef(null);

    // Auto-resize without moving cursor - use callback ref for initial focus only
    const initRef = useCallback((node) => {
        textareaRef.current = node;
        if (node) {
            node.style.height = 'auto';
            node.style.height = `${node.scrollHeight}px`;
            node.focus();
            node.setSelectionRange(node.value.length, node.value.length);
        }
    }, []);

    const handleInput = (e) => {
        setContent(e.target.value);
        // Auto-resize on input without useEffect (no cursor reset)
        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    const handleKeyDown = (e) => {
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            onSave({ ...cell, content });
        }
    };

    // Smart paste: intercept paste events and convert HTML → Markdown when possible
    const handlePaste = (e) => {
        // Only apply smart paste for markdown cells
        if (cell.type !== 'markdown') return;

        const clipboardData = e.clipboardData;
        const htmlData = clipboardData.getData('text/html');
        const plainData = clipboardData.getData('text/plain');

        const insertTextAtCursor = (text, mode) => {
            const textarea = textareaRef.current;
            if (!textarea) return;

            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const before = content.slice(0, start);
            const after = content.slice(end);
            setContent(before + text + after);
            setPasteMode(mode);

            requestAnimationFrame(() => {
                textarea.style.height = 'auto';
                textarea.style.height = `${textarea.scrollHeight}px`;
                const cursorPos = start + text.length;
                textarea.setSelectionRange(cursorPos, cursorPos);
                textarea.focus();
            });

            setTimeout(() => setPasteMode(null), 3000);
        };

        // If no HTML data (e.g. ChatGPT Copy button), normalize \[...\] / \(...\) if present
        if (!htmlData || htmlData.trim() === '') {
            const normalized = normalizePlainTextMath(plainData);
            if (normalized !== plainData) {
                e.preventDefault();
                insertTextAtCursor(normalized, 'converted');
                return;
            }
            setPasteMode('plain');
            setTimeout(() => setPasteMode(null), 3000);
            return;
        }

        // We have HTML — convert it to Markdown
        e.preventDefault();

        let markdown = '';
        let mode = 'converted';
        try {
            const prepared = prepareHtmlForTurndown(htmlData);
            markdown = turndown.turndown(prepared);
        } catch {
            // Fallback to plain text if conversion fails
            markdown = normalizePlainTextMath(plainData);
            mode = markdown !== plainData ? 'converted' : 'plain';
        }

        insertTextAtCursor(markdown, mode);
    };

    return (
        <div className="w-full flex justify-center items-center h-full p-2.5 sm:p-5 relative group group/editor">
             {/* Toolbar - always visible in edit mode */}
             <div className="absolute top-2 right-2 sm:top-4 sm:right-4 flex gap-1.5 sm:gap-2 z-10 bg-white p-1 sm:p-1.5 rounded-xl border border-ui-200 shadow-lg">
                 <Button
                     onClick={(e) => { e.stopPropagation(); onCancel(); }}
                     variant="ghost"
                     size="sm"
                     className="text-ui-500 hover:text-ui-900"
                 >
                     <X className="w-4 h-4 mr-1 sm:mr-1.5" /> Cancel
                 </Button>
                 <Button
                     onClick={(e) => { e.stopPropagation(); onSave({...cell, content}); }}
                     size="sm"
                 >
                     <Save className="w-4 h-4 mr-1 sm:mr-1.5" /> Save
                 </Button>
             </div>
             
            <div className="w-full mt-12 sm:mt-10">
                {cell.type === 'markdown' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="text-[10px] sm:text-xs font-mono text-brand-500/80 pl-2 border-l-2 border-brand-200 uppercase tracking-wider sm:tracking-widest">
                            Markdown & KaTeX <span className="hidden sm:inline">Supported · Ctrl+S to save</span>
                        </div>
                        {/* Paste mode indicator — fades in/out */}
                        <div
                            className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg transition-all duration-300 ${
                                pasteMode === 'converted'
                                    ? 'opacity-100 bg-green-50 text-green-600 border border-green-200'
                                    : pasteMode === 'plain'
                                    ? 'opacity-100 bg-ui-50 text-ui-400 border border-ui-200'
                                    : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            <ClipboardPaste className="w-3 h-3" />
                            {pasteMode === 'converted' ? 'AI paste → Markdown' : 'Plain text pasted'}
                        </div>
                    </div>
                )}
                <textarea
                    ref={initRef}
                    value={content}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder={cell.type === 'markdown' ? "Write markdown here... e.g., # Headings, **bold**, or $$ math $$" : "Write text here..."}
                    className="w-full min-h-[150px] bg-white text-ui-900 border border-ui-200 rounded-xl p-3.5 sm:p-5 focus:outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-50 transition-all resize-none font-mono text-sm leading-[1.8]"
                />
            </div>
        </div>
    );
}
