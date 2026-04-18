"use client";

import React, { useEffect, useRef } from "react";
import { Terminal as Xterm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { listen } from "@tauri-apps/api/event";
import { safeInvoke as invoke } from "@/api/tauri";
import { useL10n } from "@/hooks/useL10n";
import "@xterm/xterm/css/xterm.css";

interface TerminalProps {
  sessionId: string;
  cwd?: string | null;
  isActive?: boolean;
  onActivate?: () => void;
}

interface PtyOutputPayload {
  session_id: string;
  data: string;
}

const Terminal: React.FC<TerminalProps> = ({ sessionId, cwd, isActive = false, onActivate }) => {
  const { t } = useL10n();
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Xterm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return;

    const term = new Xterm({
      cursorBlink: true,
      cursorStyle: "bar",
      theme: {
        background: "#0e0e0e",
        foreground: "#cccccc",
        cursor: "#ffffff",
        cursorAccent: "#0e0e0e",
        selectionBackground: "#ffffff30",
        selectionForeground: "#ffffff",
        black: "#0e0e0e",
        red: "#ff6b6b",
        green: "#69db7c",
        yellow: "#ffd43b",
        blue: "#74c0fc",
        magenta: "#da77f2",
        cyan: "#66d9e8",
        white: "#cccccc",
        brightBlack: "#555555",
        brightRed: "#ff8787",
        brightGreen: "#8ce99a",
        brightYellow: "#ffe066",
        brightBlue: "#a5d8ff",
        brightMagenta: "#e599f7",
        brightCyan: "#99e9f2",
        brightWhite: "#ffffff",
      },
      fontSize: 13,
      fontFamily: "'Cascadia Code', 'Fira Code', Consolas, monospace",
      lineHeight: 1.2,
      letterSpacing: 0,
      scrollback: 5000,
      allowTransparency: true,
    });

    const fitAddon = new FitAddon();
    fitAddonRef.current = fitAddon;
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    term.focus();
    xtermRef.current = term;

    const disposable = term.onData((data) => {
      invoke("write_to_pty", { sessionId, data }).catch((error) => {
        console.error("PTY write error:", error);
      });
    });

    const resizeTerminal = () => {
      if (!terminalRef.current || !xtermRef.current || !fitAddonRef.current) return;
      if (terminalRef.current.clientWidth <= 0 || terminalRef.current.clientHeight <= 0) return;

      fitAddonRef.current.fit();
      invoke("resize_pty", {
        sessionId,
        rows: xtermRef.current.rows,
        cols: xtermRef.current.cols,
      }).catch((error) => {
        console.error("PTY resize error:", error);
      });
    };

    const resizeObserver = new ResizeObserver(() => {
      // Debounce resize to avoid excessive calls
      window.requestAnimationFrame(() => {
        resizeTerminal();
      });
    });
    resizeObserver.observe(terminalRef.current);

    // Initial resize with a slight delay to ensure DOM is ready
    window.setTimeout(resizeTerminal, 120);

    return () => {
      resizeObserver.disconnect();
      disposable.dispose();
      term.dispose();
      fitAddonRef.current = null;
      xtermRef.current = null;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!xtermRef.current) return;

    let isCancelled = false;
    let unlisten: (() => void) | undefined;

    const setup = async () => {
      try {
        const stopListening = await listen<PtyOutputPayload>("pty-output", (event) => {
          if (!xtermRef.current || event.payload.session_id !== sessionId) {
            return;
          }

          xtermRef.current.write(event.payload.data);
        });

        if (isCancelled) {
          stopListening();
          return;
        }

        unlisten = stopListening;

        xtermRef.current?.clear();
        await invoke("spawn_pty", {
          sessionId,
          cwd: cwd ?? undefined,
        });

        window.setTimeout(() => {
          const term = xtermRef.current;
          if (!term || !fitAddonRef.current) return;
          fitAddonRef.current.fit();
          void invoke("resize_pty", {
            sessionId,
            rows: term.rows,
            cols: term.cols,
          });
        }, 90);
      } catch (error) {
        const term = xtermRef.current;
        if (!isCancelled && term) {
          term.writeln(`\x1b[31m${t("terminal.error_connect")}\x1b[0m ${error}`);
        }
      }
    };

    setup();

    return () => {
      isCancelled = true;
      if (unlisten) unlisten();
      void invoke("kill_pty", { sessionId }).catch(() => undefined);
    };
  }, [cwd, sessionId, t]);

  useEffect(() => {
    if (!isActive || !xtermRef.current) return;

    xtermRef.current.focus();
    
    // Delay fit to ensure the terminal is visible and has proper dimensions
    window.setTimeout(() => {
      if (fitAddonRef.current && xtermRef.current) {
        fitAddonRef.current.fit();
        invoke("resize_pty", {
          sessionId,
          rows: xtermRef.current.rows,
          cols: xtermRef.current.cols,
        }).catch((error) => {
          console.error("PTY resize error:", error);
        });
      }
    }, 50);
  }, [isActive, sessionId]);

  return (
    <div
      className={`h-full w-full overflow-hidden ${
        isActive ? "border-white/15 bg-[#0d0d0d]" : "border-white/8 bg-[#0b0b0b]"
      }`}
      onMouseDown={onActivate}
    >
      <div ref={terminalRef} className="h-full w-full" />
    </div>
  );
};

export default Terminal;
