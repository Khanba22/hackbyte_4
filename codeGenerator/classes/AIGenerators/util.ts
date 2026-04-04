// ALl the functions which connect AI with the frontend

import { MessageContent } from "../../interfaces/MessageContent";
import { FUNCTION_PROMPT, TASK_EXTRACTOR_PROMPT, TEMPLATE_PROMPT } from "../../prompts"
import AIGenerator from "./AiGenerator"

export const TemplateGenerator = (task : string, additionalMessages : MessageContent[]= []) => {
    try {
        const AIGeneratorObject = new AIGenerator(TEMPLATE_PROMPT);
        const output = AIGeneratorObject.generateText(task, additionalMessages);

        return output;
    } catch (error) {
        console.error("error", error);
    }
}

export const FunctionGenerator = (task : string, additionalMessages : MessageContent[] = []) => {
    try {
        const AIGeneratorObject = new AIGenerator(FUNCTION_PROMPT);
        const output = AIGeneratorObject.generateText(task, additionalMessages);

        return output;
    } catch (error) {
        console.error("error", error);
    }
}

export const TaskGenerator = (task : string, additionalMessages : MessageContent[] = []) => {
    try {
        const AIGeneratorObject = new AIGenerator(TASK_EXTRACTOR_PROMPT);
        const output = AIGeneratorObject.generateText(task, additionalMessages);

        return output;
    } catch (error) {
        console.error("error", error);
    }
}
