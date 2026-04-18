"use client";

import React, { useRef, useState } from "react";
import MonacoEditor, { OnMount } from "@monaco-editor/react";
import { useApp } from "@/context/AppContext";
import TabBar from "./TabBar";
import { useL10n } from "@/hooks/useL10n";
import MarketplaceView from "./MarketplaceView";
import ReadmeViewControls from "./ReadmeViewControls";
import ReadmePreview from "./ReadmePreview";
import logoWhite from "@/assets/branding/logo-white.png";
import { getImageSrc } from "@/lib/images";

const EditorArea: React.FC = () => {
  const { currentFile, updateFileContent, openFiles, editorSettings, rootPath } = useApp();
  const { t } = useL10n();
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const [readmeViewModeByPath, setReadmeViewModeByPath] = useState<
    Record<string, "code" | "preview">
  >({});
  const safeFontSize = Math.max(11, Math.min(28, editorSettings.fontSize || 15));
  const safeLineHeight = Math.max(
    safeFontSize + 2,
    Math.max(14, Math.min(42, editorSettings.lineHeight || 22)),
  );
  const logoSrc = getImageSrc(logoWhite);
  const isReadmeFile = Boolean(currentFile && /^readme(\..+)?$/i.test(currentFile.name));
  const readmeViewMode =
    isReadmeFile && currentFile ? readmeViewModeByPath[currentFile.path] ?? "preview" : "code";
  const setReadmeViewMode = (mode: "code" | "preview") => {
    if (!currentFile) return;
    setReadmeViewModeByPath((prev) => ({ ...prev, [currentFile.path]: mode }));
  };

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    monaco.editor.defineTheme('trixty-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '5c6370', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c678dd' },
        { token: 'keyword.control', foreground: 'c678dd' },
        { token: 'keyword.operator', foreground: 'c678dd' },
        { token: 'keyword.function', foreground: 'c678dd' },
        { token: 'storage', foreground: 'c678dd' },
        { token: 'storage.type', foreground: 'c678dd' },
        { token: 'storage.modifier', foreground: 'c678dd' },
        { token: 'variable.parameter', foreground: '61afef' },
        { token: 'variable.name', foreground: 'abb2bf' },
        { token: 'variable.other.property', foreground: '61afef' },
        { token: 'identifier', foreground: 'abb2bf' },
        { token: 'type', foreground: 'e5c07b' },
        { token: 'class', foreground: 'e5c07b' },
        { token: 'function', foreground: '61afef' },
        { token: 'string', foreground: '98c379' },
        { token: 'number', foreground: 'd19a66' },
        { token: 'constant', foreground: 'd19a66' },
        { token: 'operator', foreground: 'c678dd' },
        { token: 'delimiter', foreground: 'abb2bf' },
        { token: 'delimiter.bracket', foreground: 'c678dd' },
        { token: 'tag', foreground: 'e06c75' },
        { token: 'attribute.name', foreground: 'd19a66' },
        { token: 'attribute.value', foreground: '98c379' },
        { token: 'meta.preprocessor', foreground: 'c678dd' },
        { token: 'key', foreground: '61afef' },
      ],
      colors: {
        'editor.background': '#0a0b0d',
        'editor.foreground': '#abb2bf',
        'editorLineNumber.foreground': '#4b5263',
        'editorLineNumber.activeForeground': '#abb2bf',
        'editor.lineHighlightBackground': '#15181d',
        'editorCursor.foreground': '#528bff',
        'editor.selectionBackground': '#334f7a80',
        'editor.inactiveSelectionBackground': '#334f7a40',
        'editorBracketMatch.background': '#2f3948',
        'editorBracketMatch.border': '#3b4658',
        'editorOverviewRuler.border': '#00000000',
        'editor.border': '#0f1115',
        'editorIndentGuide.background': '#232a33',
        'editorIndentGuide.activeBackground': '#7a5f96',
        'editorSuggestWidget.background': '#0f1217',
        'editorSuggestWidget.border': '#161a20',
        'editorSuggestWidget.selectedBackground': '#1c222b',
        'editorWidget.background': '#0f1217',
        'editorWidget.border': '#161a20',
      }
    });

    monaco.editor.setTheme('trixty-dark');

    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ESNext,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.CommonJS,
      noEmit: true,
      esModuleInterop: true,
      jsx: monaco.languages.typescript.JsxEmit.React,
      reactNamespace: "React",
      allowJs: true,
      typeRoots: ["node_modules/@types"],
    });

    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });
  };

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const handleEditorChange = (value: string | undefined) => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (currentFile) {
        updateFileContent(currentFile.path, value || "");
      }
    }, 300);
  };

  if (openFiles.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0e0e0e] text-[#333]">
        <div className="text-4xl opacity-10 mb-4 font-bold select-none italic tracking-tight">{t('welcome.title')}</div>
        <p className="text-[11px] opacity-40">{t('editor.empty_desc')}</p>
      </div>
    );
  }

  // Check if current tab is a virtual tab
  const isVirtualTab = currentFile?.type === "virtual";

  // Render virtual views
  const renderVirtualView = () => {
    switch (currentFile?.path) {
      case "virtual://extensions":
        return <MarketplaceView />;
      default:
        return (
          <div className="flex-1 flex items-center justify-center text-[#606060] text-sm">
            {t('editor.view_not_found')}
          </div>
        );
    }
  };
  return (
    <div className="flex-1 w-full h-full overflow-hidden flex flex-col bg-[#090a0c]">
      <TabBar />

      <div className="flex-1 overflow-hidden relative">
        {isVirtualTab ? (
          renderVirtualView()
        ) : currentFile ? (
          <div className="h-full w-full relative">
            {isReadmeFile && (
              <ReadmeViewControls mode={readmeViewMode} onChange={setReadmeViewMode} />
            )}
            {isReadmeFile && readmeViewMode === "preview" ? (
              <ReadmePreview
                fileName={currentFile.name}
                filePath={currentFile.path}
                workspaceRoot={rootPath}
                content={currentFile.content}
              />
            ) : (
              <>
                <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoSrc}
                    alt=""
                    aria-hidden={true}
                    className="w-[230px] h-[230px] object-contain opacity-[0.022] saturate-0"
                  />
                </div>
                <div className="absolute inset-0 z-[2]">
                  <MonacoEditor
                    height="100%"
                    language={currentFile.language}
                    value={currentFile.content}
                    theme="trixty-dark"
                    onMount={handleEditorDidMount}
                    onChange={handleEditorChange}
                    path={currentFile.path}
                    options={{
                      minimap: { enabled: true },
                      fontSize: safeFontSize,
                      fontFamily: editorSettings.fontFamily,
                      fontLigatures: true,
                      lineHeight: safeLineHeight,
                      letterSpacing: 0.5,
                      scrollbar: {
                        vertical: "visible",
                        horizontal: "visible",
                        useShadows: false,
                        verticalScrollbarSize: 10,
                        horizontalScrollbarSize: 10,
                      },
                      lineNumbers: "on",
                      roundedSelection: true,
                      scrollBeyondLastLine: false,
                      readOnly: false,
                      automaticLayout: true,
                      padding: { top: 15 },
                      overviewRulerBorder: false,
                      hideCursorInOverviewRuler: true,
                      renderLineHighlight: "all",
                      fixedOverflowWidgets: true,
                      bracketPairColorization: { enabled: true },
                      guides: { bracketPairs: true },
                      suggestOnTriggerCharacters: true,
                      acceptSuggestionOnEnter: "on",
                      quickSuggestions: true,
                      tabCompletion: "on",
                      wordBasedSuggestions: "allDocuments",
                      parameterHints: { enabled: true },
                      suggest: {
                        showIcons: true
                      }
                    }}
                  />
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default EditorArea;
