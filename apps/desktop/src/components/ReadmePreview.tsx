"use client";

import React, { useMemo, useState } from "react";
import { convertFileSrc, isTauri } from "@tauri-apps/api/core";
import ReactMarkdown, { type UrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { BookText, Check, Copy } from "lucide-react";

interface ReadmePreviewProps {
  fileName: string;
  filePath?: string;
  workspaceRoot?: string | null;
  content: string;
}

const ABSOLUTE_URL_PATTERN = /^[a-zA-Z][a-zA-Z\d+.-]*:/;
const WINDOWS_ABSOLUTE_PATH_PATTERN = /^[a-zA-Z]:[\\/]/;
const UNC_PATH_PATTERN = /^\\\\/;
const BADGE_MARKDOWN_PATTERN = /\[!\[([^\]]*?)\]\((.+?)\)\]\((.+?)\)/g;

const readmeSanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "details",
    "summary",
    "kbd",
    "sub",
    "sup",
    "mark",
    "picture",
    "source",
    "video",
    "audio",
  ],
  attributes: {
    ...defaultSchema.attributes,
    "*": [...(defaultSchema.attributes?.["*"] ?? []), "id", "className", "title"],
    a: [...(defaultSchema.attributes?.a ?? []), "target", "rel", "title"],
    div: [...(defaultSchema.attributes?.div ?? []), "align"],
    p: [...(defaultSchema.attributes?.p ?? []), "align"],
    h1: [...(defaultSchema.attributes?.h1 ?? []), "align"],
    h2: [...(defaultSchema.attributes?.h2 ?? []), "align"],
    h3: [...(defaultSchema.attributes?.h3 ?? []), "align"],
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      "align",
      "width",
      "height",
      "loading",
      "decoding",
    ],
    source: [
      ...(defaultSchema.attributes?.source ?? []),
      "srcSet",
      "type",
      "media",
      "sizes",
    ],
    video: [
      ...(defaultSchema.attributes?.video ?? []),
      "src",
      "controls",
      "muted",
      "loop",
      "autoPlay",
      "playsInline",
      "poster",
      "width",
      "height",
    ],
    audio: [
      ...(defaultSchema.attributes?.audio ?? []),
      "src",
      "controls",
      "muted",
      "loop",
      "autoPlay",
    ],
  },
};

const extractTextContent = (node: React.ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map((child) => extractTextContent(child)).join("");
  }

  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }

  return "";
};

const getCodeLanguage = (className?: string): string => {
  if (!className) {
    return "text";
  }

  const match = /language-([\w-]+)/.exec(className);
  return match?.[1] ?? "text";
};

const renderBadgeLinksAsHtml = (line: string) =>
  line.replace(
    BADGE_MARKDOWN_PATTERN,
    (_match, alt, imageSrc, href) =>
      `<a href="${href}" class="readme-badge-link"><img src="${imageSrc}" alt="${alt}" class="readme-badge" /></a>`,
  );

const normalizeReadmeCenteredBlocks = (markdown: string): string => {
  let centeredHeroHandled = false;

  return markdown.replace(/<div\s+align=["']center["'][^>]*>[\s\S]*?<\/div>/gi, (block) => {
    const innerMatch = block.match(/^<div[^>]*>([\s\S]*?)<\/div>$/i);
    const inner = innerMatch?.[1] ?? "";
    const trimmedInner = inner.trim();

    BADGE_MARKDOWN_PATTERN.lastIndex = 0;
    const isHeroBlock =
      !centeredHeroHandled &&
      (/<h1[\s>]/i.test(inner) || /<img[\s>]/i.test(inner) || BADGE_MARKDOWN_PATTERN.test(inner));

    BADGE_MARKDOWN_PATTERN.lastIndex = 0;

    const normalizedLines = inner.split(/\r?\n/);
    const output: string[] = [];
    const badgeBuffer: string[] = [];

    const flushBadges = () => {
      if (badgeBuffer.length === 0) {
        return;
      }

      output.push(
        `<p class="${isHeroBlock ? "readme-badges" : "readme-inline-links"}">${badgeBuffer.join(" ")}</p>`,
      );
      badgeBuffer.length = 0;
    };

    for (const line of normalizedLines) {
      const trimmedLine = line.trim();
      BADGE_MARKDOWN_PATTERN.lastIndex = 0;

      if (trimmedLine && BADGE_MARKDOWN_PATTERN.test(trimmedLine)) {
        badgeBuffer.push(renderBadgeLinksAsHtml(trimmedLine));
        continue;
      }

      flushBadges();
      output.push(line);
    }

    flushBadges();

    if (isHeroBlock) {
      centeredHeroHandled = true;
      return `<div align="center" class="readme-center-hero">\n${output.join("\n").trim()}\n</div>`;
    }

    if (/made with/i.test(trimmedInner)) {
      return `<div align="center" class="readme-center-footer">\n${output.join("\n").trim()}\n</div>`;
    }

    return `<div align="center" class="readme-center-block">\n${output.join("\n").trim()}\n</div>`;
  });
};

const toPosixPath = (input: string) => input.replace(/\\/g, "/");

const toFileUrl = (absolutePath: string): string | null => {
  const normalized = toPosixPath(absolutePath);

  if (WINDOWS_ABSOLUTE_PATH_PATTERN.test(absolutePath)) {
    return `file:///${encodeURI(normalized)}`;
  }

  if (normalized.startsWith("//")) {
    return `file:${encodeURI(normalized)}`;
  }

  if (normalized.startsWith("/")) {
    return `file://${encodeURI(normalized)}`;
  }

  return null;
};

const fromFileUrl = (fileUrl: URL, preferWindowsPath: boolean): string => {
  let pathname = decodeURIComponent(fileUrl.pathname);
  if (preferWindowsPath && /^\/[a-zA-Z]:\//.test(pathname)) {
    pathname = pathname.slice(1);
  }
  return preferWindowsPath ? pathname.replace(/\//g, "\\") : pathname;
};

const getDirectoryPath = (filePath: string): string => {
  const normalized = toPosixPath(filePath);
  const lastSlash = normalized.lastIndexOf("/");
  if (lastSlash === -1) {
    return normalized;
  }
  return normalized.slice(0, lastSlash);
};

const resolveLocalReadmeAssetPath = (
  rawUrl: string,
  readmeFilePath?: string,
  workspaceRoot?: string | null,
): string | null => {
  if (!readmeFilePath || !rawUrl) {
    return null;
  }

  const url = rawUrl.trim();
  if (!url || url.startsWith("#") || ABSOLUTE_URL_PATTERN.test(url)) {
    return null;
  }

  if (WINDOWS_ABSOLUTE_PATH_PATTERN.test(url) || UNC_PATH_PATTERN.test(url)) {
    return url;
  }

  const preferWindowsPath =
    WINDOWS_ABSOLUTE_PATH_PATTERN.test(readmeFilePath) || readmeFilePath.includes("\\");

  const baseDirectory =
    url.startsWith("/") && workspaceRoot ? workspaceRoot : getDirectoryPath(readmeFilePath);
  const relativeTarget = url.startsWith("/") && workspaceRoot ? url.replace(/^\/+/, "") : url;

  const baseFileUrl = toFileUrl(baseDirectory);
  if (!baseFileUrl) {
    return null;
  }

  try {
    const directoryUrl = baseFileUrl.endsWith("/") ? baseFileUrl : `${baseFileUrl}/`;
    const resolvedUrl = new URL(relativeTarget, directoryUrl);
    if (resolvedUrl.protocol !== "file:") {
      return null;
    }

    return fromFileUrl(resolvedUrl, preferWindowsPath);
  } catch {
    return null;
  }
};

const MarkdownCodeBlock: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [copied, setCopied] = useState(false);
  const codeElement = React.Children.toArray(children).find((child) =>
    React.isValidElement<{ className?: string; children?: React.ReactNode }>(child),
  ) as React.ReactElement<{ className?: string; children?: React.ReactNode }> | undefined;
  const codeText = extractTextContent(codeElement?.props.children ?? children).replace(/\n$/, "");
  const language = getCodeLanguage(codeElement?.props.className);

  const handleCopy = async () => {
    if (!navigator?.clipboard || !codeText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="readme-code-block">
      <div className="readme-code-toolbar">
        <span className="readme-code-language">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="readme-copy-button"
          aria-label={copied ? "Copied code block" : "Copy code block"}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
};

const ReadmePreview: React.FC<ReadmePreviewProps> = ({
  fileName,
  filePath,
  workspaceRoot,
  content,
}) => {
  const markdown = useMemo(() => {
    const rawMarkdown = content?.trim() ? content : `# ${fileName}\n\n_No content yet._`;
    return normalizeReadmeCenteredBlocks(rawMarkdown);
  }, [content, fileName]);
  const canResolveLocalAssets = useMemo(() => isTauri(), []);

  const resolvePreviewUrl = useMemo(
    () => (url?: string | null) => {
      if (!url) {
        return url ?? "";
      }

      const localPath = resolveLocalReadmeAssetPath(url, filePath, workspaceRoot);
      if (!localPath || !canResolveLocalAssets) {
        return url;
      }

      return convertFileSrc(localPath);
    },
    [canResolveLocalAssets, filePath, workspaceRoot],
  );

  const previewUrlTransform = useMemo<UrlTransform>(
    () => (url) => resolvePreviewUrl(url),
    [resolvePreviewUrl],
  );

  return (
    <div className="h-full overflow-y-auto bg-[#07090d]">
      <div className="mx-auto w-full max-w-[1040px] px-6 py-8">
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-r from-white/[0.05] via-white/[0.025] to-transparent px-4 py-3 shadow-[0_18px_60px_rgba(0,0,0,0.2)]">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/10">
            <BookText size={15} className="text-white/75" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-white/40">README Preview</p>
            <p className="text-[13px] font-medium text-white/90">{fileName}</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_top,rgba(83,162,255,0.08),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.015))] shadow-[0_28px_90px_rgba(0,0,0,0.32)]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.045),transparent_30%)]" />
          <article className="trixty-readme relative max-w-none px-8 py-8 md:px-10 md:py-10">
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkBreaks]}
              rehypePlugins={[rehypeRaw, [rehypeSanitize, readmeSanitizeSchema]]}
              urlTransform={previewUrlTransform}
              components={{
                a: ({ href, children, ...props }) => {
                  const resolvedHref =
                    typeof href === "string" ? resolvePreviewUrl(href) : (href ?? undefined);
                  const isHttpLink = Boolean(resolvedHref && /^https?:\/\//i.test(resolvedHref));
                  return (
                    <a
                      {...props}
                      href={resolvedHref}
                      target={isHttpLink ? "_blank" : undefined}
                      rel={isHttpLink ? "noreferrer noopener" : undefined}
                    >
                      {children}
                    </a>
                  );
                },
                pre: ({ children }) => <MarkdownCodeBlock>{children}</MarkdownCodeBlock>,
                img: ({ src, alt, ...props }) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    {...props}
                    src={typeof src === "string" ? resolvePreviewUrl(src) : undefined}
                    alt={alt || ""}
                    loading="lazy"
                    decoding="async"
                    className="max-w-full h-auto"
                  />
                ),
                table: ({ children, ...props }) => (
                  <div className="readme-table-wrap">
                    <table {...props}>{children}</table>
                  </div>
                ),
              }}
            >
              {markdown}
            </ReactMarkdown>
          </article>
        </div>
      </div>
    </div>
  );
};

export default ReadmePreview;
