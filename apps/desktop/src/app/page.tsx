"use client";

import React, { useEffect } from "react";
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

export default function Home() {
  const {
    isRightPanelOpen,
    isSidebarOpen,
    isBottomPanelOpen,
    openFiles,
    systemSettings,
    isInitialLoadComplete,
  } = useApp();

  useEffect(() => {
    PluginManager.bootstrap();

    const showWindow = async () => {
      const window = getCurrentWindow();
      await window.show();
    };
    void showWindow();

    primeMaterialIconPaths(getWarmupIconPaths());
  }, []);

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

        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-hidden bg-[#111]">
            {openFiles.length > 0 ? <EditorArea /> : <WelcomeScreen />}
          </div>

          {isBottomPanelOpen && (
            <div className="h-[300px] shrink-0">
              <BottomPanel />
            </div>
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
