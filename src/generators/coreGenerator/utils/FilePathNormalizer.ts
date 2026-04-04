/**
 * File Path Normalizer
 * Normalizes file paths to ensure consistent handling across the system
 * Handles cases where filePath might include fileName or have inconsistent separators
 */

import { CodeFileIdentifier } from '@/interfaces/codeeditingservice/AgentInterfaces';
import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';

/**
 * Normalize a file path identifier
 * Ensures filePath is directory-only and fileName is just the filename
 */
export function normalizeFileIdentifier(
  fileId: CodeFileIdentifier
): CodeFileIdentifier {
  let { filePath, fileName } = fileId;

  // Normalize separators (handle both / and \)
  filePath = filePath.replace(/\\/g, '/');
  
  // Remove trailing slashes
  filePath = filePath.replace(/\/+$/, '');
  
  // If filePath ends with fileName, extract it
  if (filePath.endsWith(fileName)) {
    filePath = filePath.slice(0, -(fileName.length + 1)); // Remove fileName and preceding /
  }
  
  // Ensure fileName doesn't contain path separators
  fileName = fileName.split('/').pop() || fileName;
  fileName = fileName.split('\\').pop() || fileName;

  return {
    filePath: filePath || '', // Empty string for root
    fileName
  };
}

/**
 * Normalize CodeDataInterface file path
 */
export function normalizeCodeDataInterface(
  file: CodeDataInterface
): CodeDataInterface {
  const normalized = normalizeFileIdentifier({
    filePath: file.filePath || '',
    fileName: file.fileName
  });

  return {
    ...file,
    filePath: normalized.filePath,
    fileName: normalized.fileName
  };
}

/**
 * Create file ID from path components (normalized)
 */
export function createFileId(filePath: string, fileName: string): string {
  const normalized = normalizeFileIdentifier({ filePath, fileName });
  
  if (!normalized.filePath) {
    return normalized.fileName;
  }
  
  return `${normalized.filePath}/${normalized.fileName}`;
}

/**
 * Parse file ID into components
 */
export function parseFileId(fileId: string): CodeFileIdentifier {
  // Normalize separators
  const normalized = fileId.replace(/\\/g, '/');
  
  const lastSlash = normalized.lastIndexOf('/');
  if (lastSlash === -1) {
    return { filePath: '', fileName: normalized };
  }
  
  return {
    filePath: normalized.substring(0, lastSlash),
    fileName: normalized.substring(lastSlash + 1)
  };
}

/**
 * Validate file identifier
 */
export function validateFileIdentifier(
  fileId: CodeFileIdentifier
): { valid: boolean; error?: string; normalized?: CodeFileIdentifier } {
  if (!fileId.fileName || fileId.fileName.trim() === '') {
    return { valid: false, error: 'fileName is required' };
  }

  // Check for invalid characters in fileName
  if (fileId.fileName.includes('/') || fileId.fileName.includes('\\')) {
    return {
      valid: false,
      error: 'fileName should not contain path separators',
      normalized: normalizeFileIdentifier(fileId)
    };
  }

  // Normalize and return
  const normalized = normalizeFileIdentifier(fileId);
  
  return { valid: true, normalized };
}

