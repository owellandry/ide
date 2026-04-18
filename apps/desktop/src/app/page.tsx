"use client";

import React, { useEffect, useRef, useState } from "react";
import ActivityBar from "@/components/ActivityBar";
import LeftSidebarSlot from "@/components/slots/LeftSidebarSlot";
import EditorArea from "@/components/EditorArea";
import WelcomeScreen from "@/components/WelcomeScreen";
import GlobalKeyboardShortcuts from "@/components/GlobalKeyboardShortcuts";
import RightPanelSlot from "@/components/slots/RightPanelSlot";
import BottomPanel from "@/components/BottomPanel";
import TitleBar from "@/components/TitleBar";
import SettingsView from "@/components/SettingsView";
import UpdaterDialog from "@/components/UpdaterDialog";
import OnboardingWizard from "@/components/OnboardingWizard";
import { useApp } from "@/context/AppContext";
import { PluginManager } from "@/api/PluginManager";
import { getWarmupIconPaths } from "@/lib/fileIcons";
import { primeMaterialIconPaths } from "@/lib/materialIconCache";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import type { PanelImperativeHandle } from "react-resizable-panels";

export default function Home() {
  const {
    isRightPanelOpen,
    isSidebarOpen,
    isBottomPanelOpen,
    openFiles,
    systemSettings,
    isInitialLoadComplete,
  } = useApp();
  const editorPanelRef = useRef<PanelImperativeHandle | null>(null);
  const bottomPanelRef = useRef<PanelImperativeHandle | null>(null);
  const [isBottomPanelMaximized, setIsBottomPanelMaximized] = useState(false);
  const wasBottomPanelOpenRef = useRef(isBottomPanelOpen);
  const [panelKey, setPanelKey] = useState(0);
  const savedSizeRef = useRef<{ editor: number; bottom: number }>({ editor: 70, bottom: 30 });

  useEffect(() => {
    PluginManager.bootstrap();

    const showWindow = async () => {
      const window = getCurrentWindow();
      await window.show();
    };
    void showWindow();

    primeMaterialIconPaths(getWarmupIconPaths());
  }, []);

  const toggleBottomPanelMaximize = () => {
    const nextState = !isBottomPanelMaximized;
    setIsBottomPanelMaximized(nextState);
    
    if (nextState) {
      // Save current sizes before maximizing
      const currentEditorSize = editorPanelRef.current?.getSize() ?? 70;
      const currentBottomSize = bottomPanelRef.current?.getSize() ?? 30;
      savedSizeRef.current = { editor: currentEditorSize, bottom: currentBottomSize };
      
      // Maximize: give most space to bottom panel
      editorPanelRef.current?.resize(1);
      bottomPanelRef.current?.resize(99);
    } else {
      // Restore: return to saved sizes
      editorPanelRef.current?.resize(savedSizeRef.current.editor);
      bottomPanelRef.current?.resize(savedSizeRef.current.bottom);
    }
  };

  // Reset panel sizes when bottom panel opens
  useEffect(() => {
    if (isBottomPanelOpen && !wasBottomPanelOpenRef.current) {
      // Panel just opened, reset to default sizes
      setIsBottomPanelMaximized(false);
      // Clear any saved layout from localStorage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('react-resizable-panels:layout:bottom-panel-layout');
        localStorage.removeItem('react-resizable-panels:layout');
      }
      // Force remount with new key to reset sizes
      setPanelKey(prev => prev + 1);
    }
    wasBottomPanelOpenRef.current = isBottomPanelOpen;
  }, [isBottomPanelOpen]);

  if (!isInitialLoadComplete) {
    return <div className="bg-[#0a0a0a] w-screen h-screen" />;
  }

  if (!systemSettings.hasCompletedOnboarding) {
    return <OnboardingWizard />;
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0a0a0a] text-[#999] font-sans">
      <GlobalKeyboardShortcuts />
      <TitleBar />

      <div className="flex flex-1 overflow-hidden min-h-0">
        <ActivityBar />

        {isSidebarOpen && (
          <div className="h-full border-r border-[#1a1a1a]" style={{ width: 260 }}>
            <LeftSidebarSlot />
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative">
          {openFiles.length === 0 ? (
            <>
              {/* WelcomeScreen always full size in background */}
              <div className="absolute inset-0 z-0">
                <WelcomeScreen />
              </div>
              
              {/* Terminal overlays on top when open - with resizable handle */}
              {isBottomPanelOpen && (
                <div key={`welcome-terminal-${panelKey}`} className="absolute inset-0 z-10 pointer-events-none">
                  <ResizablePanelGroup direction="vertical" className="h-full pointer-events-auto">
                    <ResizablePanel defaultSize={70} minSize={5}>
                      {/* Transparent spacer that allows clicking through to WelcomeScreen */}
                      <div className="h-full pointer-events-none" />
                    </ResizablePanel>
                    <ResizableHandle withHandle />
                    <ResizablePanel panelRef={bottomPanelRef} defaultSize={30} minSize={10}>
                      <BottomPanel
                        isMaximized={isBottomPanelMaximized}
                        onToggleMaximize={toggleBottomPanelMaximize}
                      />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </div>
              )}
            </>
          ) : (
            /* Normal resizable layout when files are open */
            isBottomPanelOpen ? (
              <ResizablePanelGroup key={`editor-terminal-${panelKey}`} direction="vertical" className="h-full">
                <ResizablePanel panelRef={editorPanelRef} defaultSize={70} minSize={1}>
                  <div className="h-full overflow-hidden bg-[#111]">
                    <EditorArea />
                  </div>
                </ResizablePanel>
                <ResizableHandle withHandle />
                <ResizablePanel panelRef={bottomPanelRef} defaultSize={30} minSize={10}>
                  <BottomPanel
                    isMaximized={isBottomPanelMaximized}
                    onToggleMaximize={toggleBottomPanelMaximize}
                  />
                </ResizablePanel>
              </ResizablePanelGroup>
            ) : (
              <div className="flex-1 overflow-hidden bg-[#111]">
                <EditorArea />
              </div>
            )
          )}
        </div>

        {isRightPanelOpen && (
          <div className="w-[380px] shrink-0 h-full border-l border-[#1a1a1a]">
            <RightPanelSlot />
          </div>
        )}
      </div>

      <SettingsView />
      <UpdaterDialog />
    </div>
  );
}
