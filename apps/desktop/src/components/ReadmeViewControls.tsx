"use client";

import React from "react";
import { Code2, BookOpenText } from "lucide-react";

type ReadmeViewMode = "code" | "preview";

interface ReadmeViewControlsProps {
  mode: ReadmeViewMode;
  onChange: (mode: ReadmeViewMode) => void;
}

interface ReadmeModeButtonProps {
  id: ReadmeViewMode;
  mode: ReadmeViewMode;
  label: string;
  icon: React.ReactNode;
  onChange: (mode: ReadmeViewMode) => void;
}

const ReadmeModeButton: React.FC<ReadmeModeButtonProps> = ({
  id,
  mode,
  label,
  icon,
  onChange,
}) => {
  const active = mode === id;
  return (
    <button
      onClick={() => onChange(id)}
      className={`px-2.5 h-7 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
        active
          ? "bg-white/15 text-white border border-white/20"
          : "bg-transparent text-white/60 border border-transparent hover:text-white hover:bg-white/10"
      }`}
    >
      {icon}
      {label}
    </button>
  );
};

const ReadmeViewControls: React.FC<ReadmeViewControlsProps> = ({ mode, onChange }) => {

  return (
    <div className="absolute top-3 right-4 z-[4] rounded-lg border border-white/10 bg-black/40 backdrop-blur-sm p-1 flex items-center gap-1">
      <ReadmeModeButton id="code" mode={mode} label="Code" icon={<Code2 size={13} />} onChange={onChange} />
      <ReadmeModeButton id="preview" mode={mode} label="Preview" icon={<BookOpenText size={13} />} onChange={onChange} />
    </div>
  );
};

export default ReadmeViewControls;
