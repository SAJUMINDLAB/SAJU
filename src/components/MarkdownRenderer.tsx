'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h3: ({ node, ...props }) => (
          <h3 className="text-xl font-bold text-violet-300 mt-8 mb-4 border-b border-violet-900/50 pb-2" {...props} />
        ),
        p: ({ node, ...props }) => (
          <p className="text-slate-300 leading-relaxed mb-5 text-base sm:text-lg" {...props} />
        ),
        blockquote: ({ node, ...props }) => (
          <blockquote 
            className="border-l-4 border-amber-400 bg-amber-400/10 pl-4 py-3 pr-4 mb-6 rounded-r-lg italic text-amber-200 font-medium text-lg sm:text-xl shadow-inner" 
            {...props} 
          />
        ),
        strong: ({ node, ...props }) => (
          <strong 
            className="font-bold text-white bg-violet-500/30 px-1 rounded mx-0.5" 
            {...props} 
          />
        ),
        ul: ({ node, ...props }) => (
          <ul className="list-disc pl-5 mb-5 space-y-2 text-slate-300" {...props} />
        ),
        li: ({ node, ...props }) => (
          <li className="leading-relaxed" {...props} />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
