import { MessageContent } from "../../interfaces/MessageContent";
import { TASK_EXTRACTOR_PROMPT } from "../../prompts";
import AIGenerator from "./AiGenerator";

class TaskExtractor extends AIGenerator{
    constructor(){
        super(TASK_EXTRACTOR_PROMPT);
    }

    async generateText(userPrompt: string, additionalMessages?: MessageContent[]): Promise<string> {
        return await super.generateText(userPrompt, additionalMessages);
    }
}

export default TaskExtractor;