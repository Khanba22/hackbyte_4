/**
 * Folder Structure Preprocessor
 * Preprocesses static code files to build a cached folder structure tree
 * This avoids heavy calculations on every API call
 */

import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';

/**
 * Tree node structure for folder hierarchy
 */
export interface FolderTreeNode {
  /** Directory name */
  name: string;
  /** Full path from root */
  path: string;
  /** Child directories */
  children: FolderTreeNode[];
  /** Files in this directory */
  files: string[];
  /** Indentation level (for rendering) */
  level: number;
}

/**
 * Preprocessed folder structure cache
 */
export interface PreprocessedFolderStructure {
  /** Root tree nodes */
  tree: FolderTreeNode[];
  /** Flat list of all directories */
  directories: string[];
  /** Map of directory path to files */
  filesByDirectory: Map<string, string[]>;
  /** Total file count */
  totalFiles: number;
  /** Cached tree string representation */
  treeString?: string;
}

/**
 * Convert payload format (like updated.json) to CodeDataInterface array
 * Input format: { "src/prisma": [{ fileName: "...", code: "..." }], ... }
 */
export function convertPayloadToCodeData(
  payload: Record<string, Array<{ fileName: string; code: string }>>
): CodeDataInterface[] {
  const codeData: CodeDataInterface[] = [];

  for (const [filePath, files] of Object.entries(payload)) {
    for (const file of files) {
      codeData.push({
        fileName: file.fileName,
        filePath: filePath || '',
        code: file.code
      });
    }
  }

  return codeData;
}

/**
 * Preprocess folder structure from CodeDataInterface files
 * Builds a tree structure that can be cached and reused
 */
export function preprocessFolderStructure(
  files: CodeDataInterface[]
): PreprocessedFolderStructure {
  // Build directory map
  const filesByDirectory = new Map<string, string[]>();
  const directories = new Set<string>();

  // Process all files
  for (const file of files) {
    const dirPath = (file.filePath || '').replace(/\\/g, '/').replace(/\/+$/, '');
    const fileName = file.fileName;

    // Track directory
    if (dirPath) {
      directories.add(dirPath);
      
      // Add file to directory
      if (!filesByDirectory.has(dirPath)) {
        filesByDirectory.set(dirPath, []);
      }
      filesByDirectory.get(dirPath)!.push(fileName);
    } else {
      // Root level files
      if (!filesByDirectory.has('')) {
        filesByDirectory.set('', []);
      }
      filesByDirectory.get('')!.push(fileName);
    }
  }

  // Build tree structure
  const tree = buildTreeStructure(filesByDirectory, directories);

  return {
    tree,
    directories: Array.from(directories).sort(),
    filesByDirectory,
    totalFiles: files.length
  };
}

/**
 * Build tree structure from directory map
 */
function buildTreeStructure(
  filesByDirectory: Map<string, string[]>,
  directories: Set<string>
): FolderTreeNode[] {
  // Build a map of path segments to nodes
  const nodeMap = new Map<string, FolderTreeNode>();
  const rootNodes: FolderTreeNode[] = [];

  // Process root files first
  const rootFiles = filesByDirectory.get('') || [];
  if (rootFiles.length > 0) {
    const rootNode: FolderTreeNode = {
      name: '(root)',
      path: '',
      children: [],
      files: rootFiles.sort(),
      level: 0
    };
    rootNodes.push(rootNode);
    nodeMap.set('', rootNode);
  }

  // Process all directories
  const sortedDirs = Array.from(directories).sort();
  
  for (const dirPath of sortedDirs) {
    const segments = dirPath.split('/').filter(s => s.length > 0);
    const files = filesByDirectory.get(dirPath) || [];
    
    // Build path incrementally
    let currentPath = '';
    let parentNode: FolderTreeNode | null = null;

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;
      
      if (!nodeMap.has(currentPath)) {
        const node: FolderTreeNode = {
          name: segment,
          path: currentPath,
          children: [],
          files: i === segments.length - 1 ? files.sort() : [],
          level: i + 1
        };

        nodeMap.set(currentPath, node);

        if (parentNode) {
          parentNode.children.push(node);
        } else {
          rootNodes.push(node);
        }
      } else {
        // Node exists, add files if this is the leaf
        if (i === segments.length - 1) {
          nodeMap.get(currentPath)!.files = files.sort();
        }
      }

      parentNode = nodeMap.get(currentPath)!;
    }
  }

  // Sort root nodes (root first, then alphabetically)
  rootNodes.sort((a, b) => {
    if (a.path === '') return -1;
    if (b.path === '') return 1;
    return a.name.localeCompare(b.name);
  });

  return rootNodes;
}

/**
 * Render tree structure to string format
 * Format: 
 * src
 * | --- Models
 *      |-- file2
 *      |--- file1
 */
export function renderTreeToString(
  structure: PreprocessedFolderStructure,
  indent: string = '  ',
  branchChar: string = '|',
  filePrefix: string = '|--',
  lastFilePrefix: string = '|---'
): string {
  const lines: string[] = [];
  
  function renderNode(node: FolderTreeNode, isLast: boolean, prefix: string = '') {
    // Render directory (only if not root or has children/files)
    if (node.level > 0 || node.children.length > 0 || node.files.length > 0) {
      const dirLine = node.level === 0 
        ? node.name 
        : prefix + `${branchChar}--- ${node.name}`;
      lines.push(dirLine);
    }

    // Calculate new prefix for children and files
    // For root level, use empty prefix, otherwise add spacing
    const childPrefix = node.level === 0 
      ? indent 
      : prefix + (isLast ? '     ' : `${branchChar}    `);

    // Render files first (before subdirectories)
    node.files.forEach((file, index) => {
      const isLastFile = index === node.files.length - 1 && node.children.length === 0;
      const fileLine = childPrefix + (isLastFile ? lastFilePrefix : filePrefix) + ` ${file}`;
      lines.push(fileLine);
    });

    // Render children (subdirectories)
    node.children.forEach((child, index) => {
      const isLastChild = index === node.children.length - 1;
      renderNode(child, isLastChild, childPrefix);
    });
  }

  // Render all root nodes
  structure.tree.forEach((node, index) => {
    const isLast = index === structure.tree.length - 1;
    renderNode(node, isLast);
  });

  return lines.join('\n');
}

/**
 * Quick preprocessing function that converts payload and builds structure
 * This is the main entry point for preprocessing the updated.json format
 */
export function quickPreprocess(
  payload: Record<string, Array<{ fileName: string; code: string }>>
): PreprocessedFolderStructure {
  const codeData = convertPayloadToCodeData(payload);
  return preprocessFolderStructure(codeData);
}

/**
 * Preprocess and render tree in one step
 * Useful for quick tree generation from payload format
 */
export function preprocessAndRender(
  payload: Record<string, Array<{ fileName: string; code: string }>>
): string {
  const structure = quickPreprocess(payload);
  return renderTreeToString(structure);
}

