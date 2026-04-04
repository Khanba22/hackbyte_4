/**
 * PayloadIndex - Searchable index for input payload entities
 * Provides fast lookup of entity definitions without loading fu ll content
 */

import {
  EntityCategory,
  AgentEntity,
  toAgentEndpoint,
  toAgentService,
  toAgentMiddleware,
  toAgentFunction,
} from '@/interfaces/codeeditingservice/EntityInterfaces';
import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';

/**
 * Summary of an entity for quick lookup (lightweight representation)
 */
export interface EntitySummary {
  id: string;
  name: string;
  type: EntityCategory;
  description: string;
  filePath?: string;
  dependencies: string[];
  isStaticGenerated: boolean;
  updated?: boolean;
}

/**
 * Search result from payload index
 */
export interface PayloadSearchResult {
  entity: EntitySummary;
  matchedField: string;
  relevanceScore: number;
}

/**
 * PayloadIndex - Indexes and provides fast access to input payload entities
 */
export class PayloadIndex {
  private byType: Map<EntityCategory, EntitySummary[]> = new Map();
  private byId: Map<string, EntitySummary> = new Map();
  private byName: Map<string, EntitySummary[]> = new Map();
  private fullEntities: Map<string, AgentEntity> = new Map();

  // Statistics
  private stats = {
    totalEntities: 0,
    byTypeCount: new Map<EntityCategory, number>(),
    indexedAt: new Date(),
  };

  constructor() {
    // Initialize type maps
    const categories: EntityCategory[] = ['endpoint', 'service', 'middleware', 'function'];
    categories.forEach(cat => {
      this.byType.set(cat, []);
      this.stats.byTypeCount.set(cat, 0);
    });
  }

  /**
   * Index all entities from backend state
   */
  indexBackendState(backendState: BackendState): void {
    // Clear existing indices
    this.clear();

    // Index endpoints
    if (backendState.endpoints) {
      backendState.endpoints.forEach(endpoint => {
        const agentEntity = toAgentEndpoint(endpoint);
        this.addEntity('endpoint', agentEntity, {
          id: endpoint.id,
          name: endpoint.name,
          type: 'endpoint',
          description: endpoint.description || '',
          filePath: undefined, // EndPointInterface doesn't have filePath
          dependencies: [
            ...(endpoint.middlewareIds || (endpoint as any).middlewareRequired || []),
            ...(endpoint.servicesRequired || []),
          ],
          isStaticGenerated: endpoint.isStaticGenerated || false,
          updated: endpoint.updated,
        });
      });
    }

    // Index services
    if (backendState.services) {
      backendState.services.forEach(service => {
        const agentEntity = toAgentService(service);
        this.addEntity('service', agentEntity, {
          id: service.id,
          name: service.serviceName,
          type: 'service',
          description: service.description,
          filePath: service.filePath,
          dependencies: [
            ...(service.dependencies?.services || service.servicesRequired || []),
            ...(service.functionIds || []),
          ],
          isStaticGenerated: service.isStaticGenerated || false,
          updated: service.updated,
        });
      });
    }

    // Index middlewares
    if (backendState.middlewares) {
      backendState.middlewares.forEach(middleware => {
        const agentEntity = toAgentMiddleware(middleware);
        this.addEntity('middleware', agentEntity, {
          id: middleware.id,
          name: middleware.middlewareName,
          type: 'middleware',
          description: middleware.description,
          filePath: middleware.filePath,
          dependencies: [],
          isStaticGenerated: middleware.isStaticGenerated || false,
          updated: middleware.updated,
        });
      });
    }

    // Index functions
    if (backendState.functions) {
      backendState.functions.forEach(fn => {
        const agentEntity = toAgentFunction(fn);
        this.addEntity('function', agentEntity, {
          id: fn.id,
          name: fn.functionName,
          type: 'function',
          description: fn.description,
          filePath: undefined, // FunctionInterface doesn't have filePath
          dependencies: fn.attachmentTypes || [],
          isStaticGenerated: fn.isStaticGenerated || false,
          updated: fn.updated,
        });
      });
    }

    this.stats.indexedAt = new Date();
  }

  /**
   * Add an entity to the index
   */
  private addEntity(type: EntityCategory, fullEntity: AgentEntity, summary: EntitySummary): void {
    // Store full entity
    this.fullEntities.set(summary.id, fullEntity);

    // Index by ID
    this.byId.set(summary.id, summary);

    // Index by type
    const typeList = this.byType.get(type) || [];
    typeList.push(summary);
    this.byType.set(type, typeList);

    // Index by name (can have multiple entities with same name in different types)
    const nameLower = summary.name.toLowerCase();
    const nameList = this.byName.get(nameLower) || [];
    nameList.push(summary);
    this.byName.set(nameLower, nameList);

    // Update stats
    this.stats.totalEntities++;
    this.stats.byTypeCount.set(type, (this.stats.byTypeCount.get(type) || 0) + 1);
  }

  /**
   * Clear all indices
   */
  private clear(): void {
    this.byId.clear();
    this.byName.clear();
    this.fullEntities.clear();

    const categories: EntityCategory[] = ['endpoint', 'service', 'middleware', 'function'];
    categories.forEach(cat => {
      this.byType.set(cat, []);
      this.stats.byTypeCount.set(cat, 0);
    });

    this.stats.totalEntities = 0;
  }

  // ==========================================
  // Query Methods
  // ==========================================

  /**
   * Get entity summary by ID
   */
  getEntitySummary(id: string): EntitySummary | undefined {
    return this.byId.get(id);
  }

  /**
   * Get all entities of a specific type
   */
  getEntitiesByType(type: EntityCategory): EntitySummary[] {
    return this.byType.get(type) || [];
  }

  /**
   * Get entities that need implementation (not static or updated)
   */
  getEntitiesNeedingImplementation(): EntitySummary[] {
    const results: EntitySummary[] = [];
    this.byId.forEach(summary => {
      if (!summary.isStaticGenerated || summary.updated) {
        results.push(summary);
      }
    });
    return results;
  }

  /**
   * Get full entity details by ID
   */
  getFullEntity(id: string): AgentEntity | undefined {
    return this.fullEntities.get(id);
  }

  /**
   * Search entities by name (partial match)
   */
  searchByName(query: string): PayloadSearchResult[] {
    const queryLower = query.toLowerCase();
    const results: PayloadSearchResult[] = [];

    this.byId.forEach(summary => {
      const nameLower = summary.name.toLowerCase();
      if (nameLower.includes(queryLower)) {
        const relevance = nameLower === queryLower ? 1.0 :
          nameLower.startsWith(queryLower) ? 0.8 : 0.5;
        results.push({
          entity: summary,
          matchedField: 'name',
          relevanceScore: relevance,
        });
      }
    });

    return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  /**
   * Search entities by description (partial match)
   */
  searchByDescription(query: string): PayloadSearchResult[] {
    const queryLower = query.toLowerCase();
    const results: PayloadSearchResult[] = [];

    this.byId.forEach(summary => {
      if (summary.description.toLowerCase().includes(queryLower)) {
        results.push({
          entity: summary,
          matchedField: 'description',
          relevanceScore: 0.5,
        });
      }
    });

    return results;
  }

  /**
   * Get entities that depend on a specific entity
   */
  getDependents(entityId: string): EntitySummary[] {
    const results: EntitySummary[] = [];
    this.byId.forEach(summary => {
      if (summary.dependencies.includes(entityId)) {
        results.push(summary);
      }
    });
    return results;
  }

  /**
   * Get all entity IDs
   */
  getAllEntityIds(): string[] {
    return Array.from(this.byId.keys());
  }

  /**
   * Get index statistics
   */
  getStats(): {
    totalEntities: number;
    byTypeCount: Record<string, number>;
    indexedAt: Date;
  } {
    const byTypeCount: Record<string, number> = {};
    this.stats.byTypeCount.forEach((count, type) => {
      byTypeCount[type] = count;
    });
    return {
      totalEntities: this.stats.totalEntities,
      byTypeCount,
      indexedAt: this.stats.indexedAt,
    };
  }

  /**
   * Get a compact summary of all entities (for system prompt context)
   */
  getCompactSummary(): string {
    const lines: string[] = ['=== Payload Index Summary ==='];

    const categories: EntityCategory[] = ['endpoint', 'service', 'middleware', 'function'];
    categories.forEach(type => {
      const entities = this.byType.get(type) || [];
      if (entities.length > 0) {
        lines.push(`\n[${type.toUpperCase()}S] (${entities.length}):`);
        entities.forEach(e => {
          const status = e.updated ? '[UPDATED]' : e.isStaticGenerated ? '[STATIC]' : '[NEW]';
          lines.push(`  - ${e.name} (${e.id}) ${status}`);
        });
      }
    });

    return lines.join('\n');
  }
}

export default PayloadIndex;

