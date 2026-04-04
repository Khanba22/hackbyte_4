/**
 * Entity Base Interface
 * Base interface that all backend entity interfaces must extend
 * Contains common properties shared across all entity types
 */
export interface EntityBase {
    /** Unique identifier for the entity */
    id: string;

    /** Description of what this entity represents */
    description?: string;

    /** UI-specific properties */
    ui?: {
        /** Position in the visual editor */
        position?: {
            x: number;
            y: number;
        };
        /** Whether the node is expanded in the UI */
        isExpanded?: boolean;
        /** Visual theme/color for the node */
        theme?: string;
    };

    /** Generated code for this entity */
    generatedCode?: string;

    /** Code generation status */
    codeGenerationStatus?: 'pending' | 'in_progress' | 'completed' | 'error';

    /** Error message if code generation failed */
    codeGenerationError?: string;
    isStaticGenerated?: boolean;

    /** 
     * Whether this entity has been updated by user interaction
     * Used to track which entities need AI integration for changes
     * - For endpoints/functions: set to true when implementation steps are changed
     * - For services: set to true when functions are attached/detached
     * Defaults to false for statically generated entities
     */
    updated?: boolean;
}

