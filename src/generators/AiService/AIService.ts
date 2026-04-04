import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";

/**
 * Base class for all AI service providers
 * Defines the interface that all AI services must implement
 */
export abstract class AIService {
    protected apiKey: string;
    protected systemPrompt: string;

    constructor(systemPrompt: string, apiKey: string) {
        this.systemPrompt = systemPrompt;
        this.apiKey = apiKey;
    }

    /**
     * Update the system prompt used by this AI service instance
     */
    public setSystemPrompt(newSystemPrompt: string): void {
        this.systemPrompt = newSystemPrompt;
    }

    /**
     * Get the current system prompt for this AI service instance
     */
    public getSystemPrompt(): string {
        return this.systemPrompt;
    }

    /**
     * Generate text response from the AI model
     * @param userPrompt The user's prompt
     * @param additionalMessages Additional context messages
     * @returns Generated text response
     */
    abstract generateText(
        userPrompt: string,
        additionalMessages?: MessageContent[]
    ): Promise<string>;

    /**
     * Generate JSON data from the AI model
     * @param userPrompt The user's prompt
     * @param schema Optional JSON schema to validate against
     * @param additionalMessages Additional context messages
     * @returns Generated JSON as string
     */
    abstract generateJSONData(
        userPrompt: string,
        schema?: unknown,
        additionalMessages?: MessageContent[]
    ): Promise<string>;
}