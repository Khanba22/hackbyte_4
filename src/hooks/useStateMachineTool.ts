/**
 * React Hook for State Machine Tool
 * 
 * Provides access to the StateMachineTool instance from React components.
 * This hook integrates with the StateManagerContext to provide tool access.
 */

import { useStateManager } from '@/context/StateManagerContext';
import { IStateMachineTool } from '@/interfaces/stateManagement/StateMachineToolInterface';

/**
 * Hook to get StateMachineTool instance
 * 
 * @returns StateMachineTool instance
 */
export function useStateMachineTool(): IStateMachineTool {
    const { tool } = useStateManager();
    return tool;
}

/**
 * Hook that provides tool methods directly
 * Alias for useStateMachineTool for better naming
 */
export function useStateMachineTools(): IStateMachineTool {
    return useStateMachineTool();
}

