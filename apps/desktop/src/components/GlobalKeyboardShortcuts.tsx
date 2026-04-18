"use client";

import { useEffect } from "react";
import { useApp } from "@/context/AppContext";
import { useL10n } from "@/hooks/useL10n";

const GlobalKeyboardShortcuts: React.FC = () => {
  const {
    isRightPanelOpen,
    setRightPanelOpen,
    isSidebarOpen,
    setSidebarOpen,
    setActiveSidebarTab,
    isBottomPanelOpen,
    setBottomPanelOpen,
    openFile,
    handleOpenFolder,
    saveCurrentFile,
    setSettingsOpen,
    closeFile,
    currentFile,
  } = useApp();
  const { t } = useL10n();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;
      const key = e.key.toLowerCase();

      if (!ctrl) return;

      // Ctrl+B - Toggle sidebar
      if (!shift && key === "b") {
        e.preventDefault();
        setSidebarOpen(!isSidebarOpen);
        return;
      }

      // Ctrl+J or Ctrl+` - Toggle terminal/bottom panel
      if (!shift && (key === "j" || key === "`")) {
        e.preventDefault();
        setBottomPanelOpen(!isBottomPanelOpen);
        return;
      }

      // Ctrl+L - Toggle AI panel
      if (!shift && key === "l") {
        e.preventDefault();
        setRightPanelOpen(!isRightPanelOpen);
        return;
      }

      // Ctrl+S - Save current file
      if (!shift && key === "s") {
        e.preventDefault();
        void saveCurrentFile();
        return;
      }

      // Ctrl+O - Open folder
      if (!shift && key === "o") {
        e.preventDefault();
        void handleOpenFolder();
        return;
      }

      // Ctrl+W / Cmd+W - Close current tab
      if (!shift && key === "w") {
        if (!currentFile) return;
        e.preventDefault();
        closeFile(currentFile.path);
        return;
      }

      // Ctrl+Shift+E - Focus explorer
      if (shift && key === "e") {
        e.preventDefault();
        setActiveSidebarTab("explorer");
        setSidebarOpen(true);
        return;
      }

      // Ctrl+Shift+F - Focus search
      if (shift && key === "f") {
        e.preventDefault();
        setActiveSidebarTab("search");
        setSidebarOpen(true);
        return;
      }

      // Ctrl+Shift+G - Focus git
      if (shift && key === "g") {
        e.preventDefault();
        setActiveSidebarTab("git");
        setSidebarOpen(true);
        return;
      }

      // Ctrl+Shift+X - Open extensions
      if (shift && key === "x") {
        e.preventDefault();
        openFile("virtual://extensions", t("extensions.title"), "", "virtual");
        return;
      }

      // Ctrl+, - Open settings
      if (key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    closeFile,
    currentFile,
    handleOpenFolder,
    isBottomPanelOpen,
    isRightPanelOpen,
    isSidebarOpen,
    openFile,
    saveCurrentFile,
    setActiveSidebarTab,
    setBottomPanelOpen,
    setRightPanelOpen,
    setSettingsOpen,
    setSidebarOpen,
    t,
  ]);

  return null;
};

export default GlobalKeyboardShortcuts;
