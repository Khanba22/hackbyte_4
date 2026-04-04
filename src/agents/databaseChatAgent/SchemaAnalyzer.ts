/**
 * Schema Analyzer
 * Analyzes database schemas for normalization issues and provides 3NF compliance checks
 * Implements industry-grade schema analysis for database design
 */

import { ModelInterface } from '@/interfaces';
import { ModelPropertyInterface } from '@/interfaces/entities/entity_blueprints/ModelPropertyInterface';
import {
    SchemaAnalysisContext,
    ModelSummary,
    RelationshipSummary,
    NormalFormIssue,
    SYSTEM_AUTO_FIELDS
} from './types';

export class SchemaAnalyzer {
    /**
     * Analyze the complete schema and generate context for the AI
     */
    analyzeSchema(models: ModelInterface[]): SchemaAnalysisContext {
        const modelSummaries = models.map(model => this.analyzeModel(model, models));
        const relationships = this.extractRelationships(models);
        const allIssues = this.collectAllIssues(modelSummaries);
        const userModelAnalysis = this.analyzeUserModel(models);

        const totalProperties = models.reduce((sum, m) => sum + (m.properties?.length || 0), 0);
        const totalReferences = relationships.length;
        const normalizationScore = this.calculateNormalizationScore(modelSummaries, allIssues);

        return {
            summary: {
                totalModels: models.length,
                totalProperties,
                totalReferences,
                normalizationScore
            },
            models: modelSummaries,
            relationships,
            issues: allIssues,
            metadata: {
                hasUserModel: userModelAnalysis.hasUserModel,
                userModelValid: userModelAnalysis.isValid,
                userModelIssues: userModelAnalysis.issues
            }
        };
    }

    /**
     * Analyze a single model for normalization issues
     */
    private analyzeModel(model: ModelInterface, allModels: ModelInterface[]): ModelSummary {
        const properties = model.properties || [];
        const issues: NormalFormIssue[] = [];

        // Check for auto-added fields that shouldn't be manually defined
        this.checkAutoAddedFields(model, issues);

        // Check 1NF violations
        this.check1NFViolations(model, issues);

        // Check 2NF violations
        this.check2NFViolations(model, issues);

        // Check 3NF violations
        this.check3NFViolations(model, allModels, issues);

        // Check for missing keys
        this.checkMissingKeys(model, issues);

        // Get reference count
        const referenceProps = properties.filter(p => p.reference);
        const referencedBy = this.findModelsReferencingThis(model.name, allModels);

        // Check for timestamp and id fields
        const hasTimestamps = properties.some(p =>
            p?.name && ['createdAt', 'updatedAt', 'created_at', 'updated_at'].includes(p.name)
        );
        const hasId = properties.some(p =>
            p?.name && ['id', '_id'].includes(p.name.toLowerCase())
        );

        // Get list of existing property names
        const existingProperties = properties
            .filter(p => p?.name)
            .map(p => p.name);

        return {
            name: model.name,
            propertyCount: properties.length,
            referenceCount: referenceProps.length,
            referencedBy,
            hasTimestamps,
            hasId,
            normalFormIssues: issues,
            existingProperties
        };
    }

    /**
     * Check for auto-added fields that shouldn't be manually defined
     */
    private checkAutoAddedFields(model: ModelInterface, issues: NormalFormIssue[]): void {
        const properties = model.properties || [];

        for (const prop of properties) {
            if (!prop?.name) continue;
            const lowerName = prop.name.toLowerCase();

            // Check for id fields
            if (lowerName === 'id' || lowerName === '_id') {
                issues.push({
                    type: '1NF',
                    description: `Field '${prop.name}' is automatically added by the system`,
                    affectedProperty: prop.name,
                    suggestion: `Remove '${prop.name}' - it will be auto-generated`,
                    severity: 'warning'
                });
            }

            // Check for timestamp fields
            if (['createdat', 'updatedat', 'created_at', 'updated_at'].includes(lowerName)) {
                issues.push({
                    type: '1NF',
                    description: `Timestamp field '${prop.name}' is automatically added by the system`,
                    affectedProperty: prop.name,
                    suggestion: `Remove '${prop.name}' - it will be auto-generated`,
                    severity: 'warning'
                });
            }
        }
    }

    /**
     * Check for 1NF violations (atomic values, no repeating groups)
     */
    private check1NFViolations(model: ModelInterface, issues: NormalFormIssue[]): void {
        const properties = model.properties || [];

        for (const prop of properties) {
            if (!prop?.name) continue;

            // Check for comma-separated values pattern in name
            if (prop.name.includes(',') || prop.name.includes('And')) {
                issues.push({
                    type: '1NF',
                    description: `Property '${prop.name}' suggests multiple values in one field`,
                    affectedProperty: prop.name,
                    suggestion: 'Split into separate atomic properties or create a related model',
                    severity: 'error'
                });
            }

            // Check for numbered properties (field1, field2, etc.)
            const numberedMatch = prop.name.match(/^(.+?)(\d+)$/);
            if (numberedMatch) {
                issues.push({
                    type: '1NF',
                    description: `Property '${prop.name}' appears to be a repeating group`,
                    affectedProperty: prop.name,
                    suggestion: `Create a separate model for '${numberedMatch[1]}' items with a reference back to '${model.name}'`,
                    severity: 'error'
                });
            }

            // Check for array of primitives that might need normalization
            if (prop.isArray && !prop.reference && prop.type !== 'String') {
                issues.push({
                    type: '1NF',
                    description: `Array of '${prop.type}' in '${prop.name}' may violate 1NF`,
                    affectedProperty: prop.name,
                    suggestion: 'Consider normalizing to a separate model if these values have additional attributes',
                    severity: 'warning'
                });
            }
        }
    }

    /**
     * Check for 2NF violations (partial dependencies)
     */
    private check2NFViolations(model: ModelInterface, issues: NormalFormIssue[]): void {
        const properties = model.properties || [];

        // Look for properties that depend on only part of a composite key
        // This is a heuristic check - we look for naming patterns
        const referenceProps = properties.filter(p => p?.reference);

        // If model has multiple references, check for properties that might only relate to one
        if (referenceProps.length >= 2) {
            for (const prop of properties) {
                if (!prop?.name || prop.reference) continue;

                // Check if property name suggests it belongs to a specific referenced entity
                for (const ref of referenceProps) {
                    if (!ref?.name) continue;
                    const refLower = ref.reference?.toLowerCase() || '';
                    const propLower = prop.name.toLowerCase();

                    if (propLower.startsWith(refLower) || propLower.includes(refLower)) {
                        issues.push({
                            type: '2NF',
                            description: `Property '${prop.name}' may depend only on '${ref.name}' reference, not the full entity`,
                            affectedProperty: prop.name,
                            suggestion: `Consider moving '${prop.name}' to the '${ref.reference}' model`,
                            severity: 'warning'
                        });
                    }
                }
            }
        }
    }

    /**
     * Check for 3NF violations (transitive dependencies)
     */
    private check3NFViolations(model: ModelInterface, allModels: ModelInterface[], issues: NormalFormIssue[]): void {
        const properties = model.properties || [];

        // Look for properties that might transitively depend on another non-key property
        const nonKeyProps = properties.filter(p => p?.name && !p.reference && !p.unique);

        // Check for common transitive dependency patterns
        const transitivePatterns = [
            { indicator: 'Name', dependent: 'Description' },
            { indicator: 'Code', dependent: 'Name' },
            { indicator: 'Status', dependent: 'StatusDescription' },
            { indicator: 'Category', dependent: 'CategoryName' },
            { indicator: 'Type', dependent: 'TypeName' },
            { indicator: 'Country', dependent: 'CountryCode' },
            { indicator: 'City', dependent: 'CityCode' },
            { indicator: 'ZipCode', dependent: 'City' },
            { indicator: 'ZipCode', dependent: 'State' }
        ];

        for (const pattern of transitivePatterns) {
            const hasIndicator = nonKeyProps.some(p =>
                p.name && p.name.toLowerCase().includes(pattern.indicator.toLowerCase())
            );
            const hasDependent = nonKeyProps.some(p =>
                p.name && p.name.toLowerCase().includes(pattern.dependent.toLowerCase())
            );

            if (hasIndicator && hasDependent) {
                issues.push({
                    type: '3NF',
                    description: `Possible transitive dependency: '${pattern.dependent}' may depend on '${pattern.indicator}'`,
                    suggestion: `Consider creating a separate '${pattern.indicator}' model with these related fields`,
                    severity: 'warning'
                });
            }
        }

        // Check for denormalized lookup data
        for (const prop of nonKeyProps) {
            if (!prop?.name) continue;
            const propLower = prop.name.toLowerCase();

            // Check for common denormalized patterns
            if (propLower.endsWith('name') && !propLower.startsWith('name')) {
                const entityName = prop.name.replace(/name$/i, '');
                const hasReference = properties.some(p =>
                    p?.name && (p.name.toLowerCase() === entityName.toLowerCase() ||
                    p.reference?.toLowerCase() === entityName.toLowerCase())
                );

                if (!hasReference) {
                    issues.push({
                        type: '3NF',
                        description: `'${prop.name}' appears to be derived data that should be a reference`,
                        affectedProperty: prop.name,
                        suggestion: `Consider creating a '${entityName}' model and referencing it instead`,
                        severity: 'warning'
                    });
                }
            }
        }
    }

    /**
     * Check for missing keys and indexes
     */
    private checkMissingKeys(model: ModelInterface, issues: NormalFormIssue[]): void {
        const properties = model.properties || [];

        // Check for commonly indexed fields that should have index: true
        const commonIndexFields = ['email', 'username', 'slug', 'code', 'status', 'type'];
        for (const prop of properties) {
            if (!prop?.name) continue;
            if (commonIndexFields.includes(prop.name.toLowerCase()) && !prop.index && !prop.unique) {
                issues.push({
                    type: '3NF',
                    description: `Field '${prop.name}' is commonly queried but has no index`,
                    affectedProperty: prop.name,
                    suggestion: `Consider adding an index to '${prop.name}' for better query performance`,
                    severity: 'warning'
                });
            }
        }

        // Check for unique constraints on natural keys
        const naturalKeyPatterns = ['email', 'username', 'code', 'slug', 'sku', 'isbn'];
        for (const prop of properties) {
            if (!prop?.name) continue;
            if (naturalKeyPatterns.some(p => prop.name.toLowerCase().includes(p)) && !prop.unique) {
                issues.push({
                    type: '3NF',
                    description: `'${prop.name}' appears to be a natural key but lacks unique constraint`,
                    affectedProperty: prop.name,
                    suggestion: `Add unique: true to '${prop.name}' to enforce data integrity`,
                    severity: 'warning'
                });
            }
        }
    }

    /**
     * Analyze User model for required fields
     */
    private analyzeUserModel(models: ModelInterface[]): { hasUserModel: boolean; isValid: boolean; issues: string[] } {
        const userModel = models.find(m => m?.name && m.name.toLowerCase() === 'user');

        if (!userModel) {
            return {
                hasUserModel: false,
                isValid: true,
                issues: []
            };
        }

        const properties = userModel.properties || [];
        const propertyNames = properties.filter(p => p?.name).map(p => p.name.toLowerCase());
        const issues: string[] = [];

        // Check for required fields with exact naming
        const requiredFields = SYSTEM_AUTO_FIELDS.userModelRequiredFields;
        for (const field of requiredFields) {
            if (!propertyNames.includes(field)) {
                issues.push(`Missing required field: '${field}'`);
            }
        }

        // Check for invalid variations
        const invalidVariations = SYSTEM_AUTO_FIELDS.invalidUserFieldVariations as readonly string[];
        for (const prop of properties) {
            if (prop?.name && invalidVariations.includes(prop.name)) {
                issues.push(`Invalid field name '${prop.name}' - use standard naming instead`);
            }
        }

        // Check for password field (should be 'password', not 'hashPassword', etc.)
        const passwordField = properties.find(p =>
            p?.name && (p.name.toLowerCase().includes('password') || p.name.toLowerCase().includes('pass'))
        );
        if (passwordField && passwordField.name !== 'password') {
            issues.push(`Password field should be named 'password', not '${passwordField.name}'`);
        }

        // Check for email field
        const emailField = properties.find(p =>
            p?.name && (p.name.toLowerCase().includes('email') || p.name.toLowerCase().includes('mail'))
        );
        if (emailField && emailField.name !== 'email') {
            issues.push(`Email field should be named 'email', not '${emailField.name}'`);
        }

        // Check for username field
        const usernameField = properties.find(p =>
            p?.name && (p.name.toLowerCase().includes('username') || p.name.toLowerCase() === 'name')
        );
        if (usernameField && usernameField.name !== 'username') {
            issues.push(`Username field should be named 'username', not '${usernameField.name}'`);
        }

        return {
            hasUserModel: true,
            isValid: issues.length === 0,
            issues
        };
    }

    /**
     * Extract all relationships from models
     */
    private extractRelationships(models: ModelInterface[]): RelationshipSummary[] {
        const relationships: RelationshipSummary[] = [];

        for (const model of models) {
            if (!model?.name) continue;
            const properties = model.properties || [];

            for (const prop of properties) {
                if (prop?.name && prop.reference) {
                    relationships.push({
                        sourceModel: model.name,
                        targetModel: prop.reference,
                        fieldName: prop.name,
                        type: prop.isArray ? 'one-to-many' : 'many-to-one',
                        isArray: prop.isArray || false
                    });
                }
            }
        }

        return relationships;
    }

    /**
     * Find models that reference a given model
     */
    private findModelsReferencingThis(modelName: string, allModels: ModelInterface[]): string[] {
        const referencingModels: string[] = [];

        for (const model of allModels) {
            if (!model?.name || model.name === modelName) continue;

            const hasReference = (model.properties || []).some(p => p?.reference === modelName);
            if (hasReference) {
                referencingModels.push(model.name);
            }
        }

        return referencingModels;
    }

    /**
     * Collect all issues from model summaries
     */
    private collectAllIssues(modelSummaries: ModelSummary[]): NormalFormIssue[] {
        const allIssues: NormalFormIssue[] = [];

        for (const summary of modelSummaries) {
            for (const issue of summary.normalFormIssues) {
                allIssues.push({
                    ...issue,
                    description: `[${summary.name}] ${issue.description}`
                });
            }
        }

        return allIssues;
    }

    /**
     * Calculate normalization score (0-100)
     */
    private calculateNormalizationScore(modelSummaries: ModelSummary[], issues: NormalFormIssue[]): number {
        if (modelSummaries.length === 0) return 100;

        let score = 100;

        // Deduct points for each issue based on severity and type
        for (const issue of issues) {
            switch (issue.type) {
                case '1NF':
                    score -= issue.severity === 'error' ? 15 : 5;
                    break;
                case '2NF':
                    score -= issue.severity === 'error' ? 10 : 4;
                    break;
                case '3NF':
                    score -= issue.severity === 'error' ? 8 : 3;
                    break;
            }
        }

        // Bonus for proper key usage
        const modelsWithUniqueKeys = modelSummaries.filter(m =>
            !m.hasId // Not manually defining id is good
        ).length;
        score += (modelsWithUniqueKeys / modelSummaries.length) * 5;

        return Math.max(0, Math.min(100, Math.round(score)));
    }

    /**
     * Generate compact text representation for AI context
     */
    toCompactText(context: SchemaAnalysisContext): string {
        const lines: string[] = [];

        lines.push('## SCHEMA ANALYSIS');
        lines.push(`Models: ${context.summary.totalModels} | Properties: ${context.summary.totalProperties} | References: ${context.summary.totalReferences}`);
        lines.push(`Normalization Score: ${context.summary.normalizationScore}/100`);
        lines.push('');

        // Model summaries
        for (const model of context.models) {
            lines.push(`### ${model.name}`);
            lines.push(`  Props: ${model.propertyCount} | Refs: ${model.referenceCount} | Referenced by: ${model.referencedBy.join(', ') || 'None'}`);

            if (model.normalFormIssues.length > 0) {
                lines.push(`  Issues:`);
                for (const issue of model.normalFormIssues) {
                    lines.push(`    - [${issue.type}] ${issue.description}`);
                }
            }
        }

        // Relationships
        if (context.relationships.length > 0) {
            lines.push('');
            lines.push('## RELATIONSHIPS');
            for (const rel of context.relationships) {
                const arrow = rel.isArray ? '→→' : '→';
                lines.push(`  ${rel.sourceModel}.${rel.fieldName} ${arrow} ${rel.targetModel} (${rel.type})`);
            }
        }

        // User model status
        if (context.metadata.hasUserModel) {
            lines.push('');
            lines.push('## USER MODEL STATUS');
            lines.push(`  Valid: ${context.metadata.userModelValid ? '✓' : '✗'}`);
            if (context.metadata.userModelIssues.length > 0) {
                for (const issue of context.metadata.userModelIssues) {
                    lines.push(`  - ${issue}`);
                }
            }
        }

        return lines.join('\n');
    }

    /**
     * Get list of fields that should NOT be generated
     */
    getProhibitedFields(): string[] {
        return [...SYSTEM_AUTO_FIELDS.autoAddedFields];
    }

    /**
     * Validate that a property is allowed
     */
    isPropertyAllowed(propertyName: string): { allowed: boolean; reason?: string } {
        const lowerName = propertyName.toLowerCase();

        // Check for auto-added fields
        if (SYSTEM_AUTO_FIELDS.autoAddedFields.some(f => f.toLowerCase() === lowerName)) {
            return {
                allowed: false,
                reason: `'${propertyName}' is automatically added by the system`
            };
        }

        return { allowed: true };
    }
}

export default SchemaAnalyzer;

