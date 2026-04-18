"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BookText } from "lucide-react";

interface ReadmePreviewProps {
  fileName: string;
  content: string;
}

const ReadmePreview: React.FC<ReadmePreviewProps> = ({ fileName, content }) => {
  const markdown = content?.trim() ? content : `# ${fileName}\n\n_No content yet._`;

  return (
    <div className="h-full overflow-y-auto bg-[#090a0c]">
      <div className="mx-auto w-full max-w-[1100px] px-8 py-10">
        <div className="mb-8 rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.04] via-white/[0.02] to-transparent px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/10">
            <BookText size={15} className="text-white/75" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">README Preview</p>
            <p className="text-[13px] text-white/90 font-medium">{fileName}</p>
          </div>
        </div>

        <article className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-headings:font-semibold prose-p:text-[#b9c0cb] prose-li:text-[#b9c0cb] prose-strong:text-white prose-a:text-sky-300 prose-code:text-[#d7dce5] prose-code:bg-white/10 prose-code:px-1 prose-code:py-[2px] prose-code:rounded prose-pre:bg-[#0d1014] prose-pre:border prose-pre:border-white/10">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
        </article>
      </div>
    </div>
  );
};

export default ReadmePreview;
