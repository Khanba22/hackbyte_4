/**
 * Factory function to create a StateMachineTool instance
 * 
 * This function creates both EntityManager and AdvancedStateManager instances
 * and returns a configured StateMachineTool ready to use.
 */

import { EntityManager } from '../EntityManager';
import { AdvancedStateManager } from './AdvancedStateManager';
import { StateMachineTool } from './StateMachineTool';
import { IStateMachineTool } from '@/interfaces/stateManagement/StateMachineToolInterface';

/**
 * Create a new StateMachineTool instance
 * @param entityManager - Optional existing EntityManager instance. If not provided, a new one will be created.
 * @returns A configured StateMachineTool instance
 */
export function createStateMachineTool(entityManager?: EntityManager): IStateMachineTool {
    const em = entityManager || new EntityManager();
    const stateManager = new AdvancedStateManager(em);
    return new StateMachineTool(stateManager, em);
}

/**
 * Create a StateMachineTool from existing AdvancedStateManager and EntityManager instances
 * @param stateManager - AdvancedStateManager instance
 * @param entityManager - EntityManager instance
 * @returns A configured StateMachineTool instance
 */
export function createStateMachineToolFromInstances(
    stateManager: AdvancedStateManager,
    entityManager: EntityManager
): IStateMachineTool {
    return new StateMachineTool(stateManager, entityManager);
}

