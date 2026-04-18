"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { useApp, FileState } from "@/context/AppContext";
import { getFileIconSpec } from "@/lib/fileIcons";
import { primeMaterialIconPaths } from "@/lib/materialIconCache";
import MaterialIcon from "@/components/ui/MaterialIcon";

const TabBar: React.FC = () => {
  const { openFiles, currentFile, setCurrentFile, closeFile } = useApp();

  useEffect(() => {
    const paths = openFiles
      .map((file) => getFileIconSpec(file.name, file.type === "virtual").src)
      .filter((src): src is string => typeof src === "string");

    primeMaterialIconPaths(paths);
  }, [openFiles]);

  const getFileIcon = (file: FileState) => {
    const iconSpec = getFileIconSpec(file.name, file.type === "virtual");
    if (iconSpec.src) {
      return (
        <MaterialIcon
          src={iconSpec.src}
          alt={iconSpec.alt}
          size={13}
          className="w-[13px] h-[13px] object-contain shrink-0"
          fallback={<iconSpec.Icon size={13} className={iconSpec.className} />}
        />
      );
    }

    const FileIcon = iconSpec.Icon;
    return <FileIcon size={13} className={iconSpec.className} />;
  };

  if (openFiles.length === 0) return null;

  return (
    <div className="flex bg-[#0f0f0f] h-[36px] overflow-x-auto scrollbar-none border-b border-[#1a1a1a] shrink-0">
      {openFiles.map((file) => {
        const isActive = currentFile?.path === file.path;
        return (
          <div
            key={file.path}
            onClick={() => setCurrentFile(file)}
            className={`relative flex items-center gap-2 px-3 min-w-[100px] max-w-[180px] h-full cursor-pointer transition-all border-r border-[#1a1a1a] group ${
              isActive
                ? "bg-[#141414] text-white" 
                : "text-[#666] hover:text-[#999] hover:bg-[#111]"
            }`}
          >
            {isActive && <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/40" />}
            
            <div className="flex w-[14px] h-[14px] shrink-0 items-center justify-center overflow-hidden">
              {getFileIcon(file)}
            </div>
            
            <span className="text-[11px] truncate flex-1">
              {file.name}
            </span>

            {file.isModified && (
              <div className="w-[6px] h-[6px] rounded-full bg-white/40 shrink-0" />
            )}

            <button
              onClick={(e) => { e.stopPropagation(); closeFile(file.path); }}
              className={`p-0.5 rounded hover:bg-white/10 transition-opacity shrink-0 ${
                isActive ? "opacity-60 hover:opacity-100" : "opacity-0 group-hover:opacity-60 hover:!opacity-100"
              }`}
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default TabBar;
