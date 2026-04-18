import type { IconType } from "react-icons";
import { FaFile, FaFileCode, FaFolder, FaFolderOpen, FaTerminal } from "react-icons/fa6";
import { materialIconThemeMap } from "@/generated/materialIconTheme.generated";

export interface IconSpec {
  Icon: IconType;
  className: string;
  src?: string;
  alt: string;
}

const DEFAULT_FILE_CLASS = "text-[#8a8a8a]";
const DEFAULT_FOLDER_CLASS = "text-[#7f7f7f]";

const FILE_NAME_OVERRIDES: Record<string, string> = {
  ".env": "tune",
  ".env.example": "tune",
  ".env.local": "tune",
  ".env.development": "tune",
  ".env.production": "tune",
  "bun.lock": "bun",
  "bun.lockb": "bun",
  "pnpm-lock.yaml": "pnpm",
  "yarn.lock": "yarn",
  "package-lock.json": "npm",
};

const FILE_EXTENSION_OVERRIDES: Record<string, string> = {
  bat: "console",
  cmd: "console",
  ps1: "powershell",
  sh: "console",
  bash: "console",
  zsh: "console",
  fish: "console",
  cjs: "javascript",
  mjs: "javascript",
  cts: "typescript",
  mts: "typescript",
  ts: "typescript",
  js: "javascript",
  jsx: "react",
  mdx: "mdx",
  yml: "yaml",
};

const FOLDER_NAME_OVERRIDES: Record<string, string> = {
  ".turbo": "folder-turborepo",
  ".vscode": "folder-vscode",
  src: "folder-src",
  app: "folder-app",
  scripts: "folder-scripts",
  assets: "folder-resource",
};

const LANGUAGE_FALLBACK_BY_EXTENSION: Record<string, string> = {
  ts: "typescript",
  cts: "typescript",
  mts: "typescript",
  js: "javascript",
  cjs: "javascript",
  mjs: "javascript",
  jsx: "javascriptreact",
  tsx: "typescriptreact",
  py: "python",
  rs: "rust",
  go: "go",
  java: "java",
  kt: "kotlin",
  swift: "swift",
  php: "php",
  rb: "ruby",
  md: "markdown",
  yml: "yaml",
  yaml: "yaml",
  json: "json",
  html: "html",
  css: "css",
  scss: "scss",
  svg: "svg",
  sql: "sql",
  toml: "toml",
  xml: "xml",
  dockerfile: "dockerfile",
};

const fallbackFileIconPath =
  materialIconThemeMap.iconPathById[materialIconThemeMap.defaultIcons.file];
const fallbackFolderIconPath =
  materialIconThemeMap.iconPathById[materialIconThemeMap.defaultIcons.folder];
const fallbackOpenFolderIconPath =
  materialIconThemeMap.iconPathById[materialIconThemeMap.defaultIcons.folderOpen];

const normalizeName = (name: string) => name.trim().toLowerCase();

const resolveIconPathById = (iconId?: string, fallbackPath?: string) => {
  if (iconId) {
    const resolved = materialIconThemeMap.iconPathById[iconId];
    if (resolved) {
      return resolved;
    }
  }

  return fallbackPath;
};

const getExtensionCandidates = (fileName: string) => {
  const normalized = normalizeName(fileName);
  const parts = normalized.split(".");

  if (parts.length <= 1) {
    return [];
  }

  const candidates: string[] = [];
  for (let i = 1; i < parts.length; i += 1) {
    const ext = parts.slice(i).join(".");
    if (ext) {
      candidates.push(ext);
    }
  }

  return candidates;
};

const resolveFileIconId = (normalizedFileName: string, isVirtual: boolean) => {
  if (isVirtual) {
    return "console";
  }

  const byName =
    FILE_NAME_OVERRIDES[normalizedFileName] ?? materialIconThemeMap.fileNames[normalizedFileName];
  if (byName) {
    return byName;
  }

  const extensionCandidates = getExtensionCandidates(normalizedFileName);
  for (const ext of extensionCandidates) {
    const byExt =
      FILE_EXTENSION_OVERRIDES[ext] ?? materialIconThemeMap.fileExtensions[ext];
    if (byExt) {
      return byExt;
    }

    const languageId = LANGUAGE_FALLBACK_BY_EXTENSION[ext];
    if (languageId) {
      const languageIcon = materialIconThemeMap.languageIds[languageId];
      if (languageIcon) {
        return languageIcon;
      }
    }
  }

  return undefined;
};

const resolveFolderIconId = (normalizedFolderName: string, isOpen: boolean) => {
  const folderMap = isOpen
    ? materialIconThemeMap.folderNamesExpanded
    : materialIconThemeMap.folderNames;
  const rootFolderMap = isOpen
    ? materialIconThemeMap.rootFolderNamesExpanded
    : materialIconThemeMap.rootFolderNames;

  return (
    FOLDER_NAME_OVERRIDES[normalizedFolderName] ??
    folderMap[normalizedFolderName] ??
    rootFolderMap[normalizedFolderName]
  );
};

export const getFileIconSpec = (fileName: string, isVirtual = false): IconSpec => {
  const normalizedFileName = normalizeName(fileName);
  const iconId = resolveFileIconId(normalizedFileName, isVirtual);
  const src = resolveIconPathById(iconId, fallbackFileIconPath);

  return {
    Icon: isVirtual ? FaTerminal : FaFileCode,
    className: DEFAULT_FILE_CLASS,
    src,
    alt: `${fileName || "file"} icon`,
  };
};

export const getFolderIconSpec = (folderName: string, isOpen: boolean): IconSpec => {
  const normalizedFolderName = normalizeName(folderName);
  const iconId = resolveFolderIconId(normalizedFolderName, isOpen);
  const src = resolveIconPathById(
    iconId,
    isOpen ? fallbackOpenFolderIconPath : fallbackFolderIconPath,
  );

  return {
    Icon: isOpen ? FaFolderOpen : FaFolder,
    className: DEFAULT_FOLDER_CLASS,
    src,
    alt: `${folderName || "folder"} icon`,
  };
};

export const getDefaultFileIconSpec = (): IconSpec => ({
  Icon: FaFile,
  className: DEFAULT_FILE_CLASS,
  src: fallbackFileIconPath,
  alt: "file icon",
});

const WARMUP_FILE_NAMES = [
  "package.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "tsconfig.json",
  "next.config.ts",
  ".env",
  ".gitignore",
  "README.md",
  "Dockerfile",
  "index.ts",
  "index.tsx",
  "app.tsx",
  "main.rs",
  "script.sh",
  "run.bat",
  "run.cmd",
  "image.svg",
  "logo.png",
];

const WARMUP_FOLDER_NAMES = [
  "src",
  "app",
  ".vscode",
  ".turbo",
  "node_modules",
  "scripts",
  "assets",
  "public",
  "components",
  "pages",
  "hooks",
  "styles",
];

export const getWarmupIconPaths = (): string[] => {
  const paths = new Set<string>();

  for (const fileName of WARMUP_FILE_NAMES) {
    const spec = getFileIconSpec(fileName, false);
    if (spec.src) {
      paths.add(spec.src);
    }
  }

  for (const folderName of WARMUP_FOLDER_NAMES) {
    const closedSpec = getFolderIconSpec(folderName, false);
    const openSpec = getFolderIconSpec(folderName, true);

    if (closedSpec.src) {
      paths.add(closedSpec.src);
    }
    if (openSpec.src) {
      paths.add(openSpec.src);
    }
  }

  const fallbackSpec = getDefaultFileIconSpec();
  if (fallbackSpec.src) {
    paths.add(fallbackSpec.src);
  }

  return Array.from(paths);
};
