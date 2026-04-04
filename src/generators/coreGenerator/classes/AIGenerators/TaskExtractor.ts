import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { TASK_EXTRACTOR_PROMPT } from "../../prompts";
import AIGenerator from "./AiGenerator";

class TaskExtractor extends AIGenerator{
    constructor(modelConfig?: ModelConfig){
        super(TASK_EXTRACTOR_PROMPT, undefined, modelConfig);
    }

    async generateText(userPrompt: string, additionalMessages?: MessageContent[]): Promise<string> {
        return await super.generateText(userPrompt, additionalMessages);
    }
}

export default TaskExtractor;