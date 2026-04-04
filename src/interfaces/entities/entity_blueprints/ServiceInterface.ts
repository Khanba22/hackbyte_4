import { EntityBase } from "./EntityBase";
import { FunctionInterface } from "./FunctionInterface";

/**
 * Service Data Member
 * Represents a property/field of the service class
 */
export interface ServiceDataMember {
    /** Type of the data member (e.g., "string", "number", "UserService", "Database") */
    type: string;
    
    /** Default value (if any) */
    defaultValue?: unknown;
    
    /** Access modifier for the class property */
    accessModifier?: 'public' | 'private' | 'protected';
    
    /** Description of the data member */
    description?: string;
    
    /** Whether this is a readonly property */
    readonly?: boolean;
}

/**
 * Service Interface
 * Represents a service class/module containing business logic functions
 * Services aggregate multiple functions into business logic classes
 */
export interface ServiceInterface extends EntityBase {
    /** Name of the service */
    serviceName: string;

    /** Description of what this service does (required for services) */
    description: string;

    /** Data members/properties of the service class (enhanced structure) */
    dataMembers: Record<string, ServiceDataMember | string>;

    /** Function IDs - PRIMARY: References to function nodes */
    functionIds?: string[];

    /** Functions/methods contained in this service - DEPRECATED: Use functionIds instead */
    /** @deprecated Use functionIds instead. Functions are stored separately as entities. */
    serviceFunctions?: FunctionInterface[];

    /** Dependencies this service requires */
    dependencies?: {
        /** NPM packages (for Node.js) or Python packages with optional versions */
        packages?: Array<{ name: string; version?: string }>;
        /** Internal service dependencies (Service IDs) */
        services?: string[];
        /** Model IDs for type references */
        models?: string[];
        /** External API dependencies */
        externalApis?: Array<{
            name: string;
            baseUrl?: string;
            description?: string;
        }>;
    };

    /** Service IDs required by this service (for linked/orchestration services - edge creation) */
    servicesRequired?: string[];

    /** Whether this service is a singleton */
    isSingleton?: boolean;
    
    /** Class-level access modifier */
    accessModifier?: 'public' | 'private' | 'protected';
    
    /** Parent class to extend (optional) */
    extends?: string;
    
    /** Interfaces to implement */
    implements?: string[];

    /** Initialization code/configuration */
    initialization?: string;

    /** File path where this service will be generated */
    filePath?: string;

    /** File name for this service */
    fileName?: string;
}