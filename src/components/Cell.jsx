import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Edit3, Trash2 } from 'lucide-react';
import Button from './ui/Button';

export default function Cell({ cell, onEdit, onDelete }) {
    const isMarkdown = cell.type === 'markdown';

    return (
        <div className="w-full h-full px-6 py-5 text-ui-600 relative group flex flex-col justify-center">
            {/* Action Buttons (visible on hover) */}
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-white/90 backdrop-blur-sm p-1 rounded-lg border border-ui-200 shadow-lg">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); onEdit(cell); }}
                    className="w-8 h-8 text-ui-400 hover:text-brand-600 hover:bg-brand-50"
                    title="Edit block"
                >
                    <Edit3 className="w-4 h-4" />
                </Button>
                <Button
                    variant="ghostDanger"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); onDelete(cell.id); }}
                    className="w-8 h-8"
                    title="Delete block"
                >
                    <Trash2 className="w-4 h-4" />
                </Button>
            </div>

            {/* Content Display */}
            <div className="cell-prose max-w-4xl w-full my-auto">
                {isMarkdown ? (
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                        components={{
                            h1: ({ node, ...props }) => <h1 className="text-[1.75rem] font-bold text-ui-900 mt-6 mb-3 pb-2 border-b border-ui-100 leading-snug" {...props} />,
                            h2: ({ node, ...props }) => <h2 className="text-[1.4rem] font-semibold text-ui-900 mt-5 mb-2.5 leading-snug" {...props} />,
                            h3: ({ node, ...props }) => <h3 className="text-[1.15rem] font-semibold text-ui-900 mt-4 mb-2 leading-snug" {...props} />,
                            h4: ({ node, ...props }) => <h4 className="text-base font-semibold text-ui-900 mt-3 mb-1.5 leading-snug" {...props} />,
                            p: ({ node, ...props }) => <p className="text-ui-600 text-[0.94rem] leading-[1.85] mb-3" {...props} />,
                            ul: ({ node, ...props }) => <ul className="list-disc list-inside text-ui-600 text-[0.94rem] leading-[1.85] mb-3 pl-2 space-y-1" {...props} />,
                            ol: ({ node, ...props }) => <ol className="list-decimal list-inside text-ui-600 text-[0.94rem] leading-[1.85] mb-3 pl-2 space-y-1" {...props} />,
                            li: ({ node, ...props }) => <li className="text-ui-600" {...props} />,
                            a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:text-brand-700 underline underline-offset-2" />,
                            blockquote: ({ node, ...props }) => <blockquote className="border-l-[3px] border-brand-200 bg-brand-50/50 py-2 pr-4 pl-4 my-3 text-ui-500 italic rounded-r" {...props} />,
                            code: ({ node, inline, ...props }) => inline
                                ? <code className="bg-ui-50 text-brand-600 px-1.5 py-0.5 rounded text-[0.85em] font-mono border border-ui-100" {...props} />
                                : <code className="block bg-ui-50 text-ui-700 p-4 rounded-lg my-3 text-sm font-mono overflow-x-auto border border-ui-200" {...props} />,
                            pre: ({ node, ...props }) => <pre className="bg-ui-50 rounded-lg my-3 overflow-x-auto border border-ui-200" {...props} />,
                            strong: ({ node, ...props }) => <strong className="font-semibold text-ui-900" {...props} />,
                            em: ({ node, ...props }) => <em className="text-ui-700" {...props} />,
                            hr: ({ node, ...props }) => <hr className="border-ui-200 my-5" {...props} />,
                            table: ({ node, ...props }) => <div className="overflow-x-auto my-3"><table className="w-full border-collapse text-sm" {...props} /></div>,
                            th: ({ node, ...props }) => <th className="border border-ui-200 bg-ui-50 px-3 py-2 text-left text-ui-900 font-semibold" {...props} />,
                            td: ({ node, ...props }) => <td className="border border-ui-200 px-3 py-2 text-ui-600" {...props} />,
                            img: ({ node, ...props }) => <img className="rounded-lg max-w-full my-3 shadow-sm border border-ui-100" {...props} />,
                        }}
                    >
                        {cell.content || '*Empty Markdown Block*'}
                    </ReactMarkdown>
                ) : (
                    <p className="whitespace-pre-wrap font-sans text-[0.94rem] leading-[1.85] text-ui-600">
                        {cell.content || 'Empty Text Block'}
                    </p>
                )}
            </div>
        </div>
    );
}
