/**
 * Context Module - Pre-indexing and context management
 */

export { PayloadIndex } from './PayloadIndex';
export type { EntitySummary, PayloadSearchResult } from './PayloadIndex';

export { CodeIndex } from './CodeIndex';
export type { FileMetadata, SymbolInfo, ImportInfo, SymbolLocation, CodeSearchResult } from './CodeIndex';

export { ContextIndexer } from './ContextIndexer';
export type { UnifiedSearchResult, TaskContext } from './ContextIndexer';

export { default } from './ContextIndexer';

 