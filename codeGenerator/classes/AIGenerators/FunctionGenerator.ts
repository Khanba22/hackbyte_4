// import { TaskInterface } from "../../interfaces/TaskInterface";
import { FUNCTION_PROMPT } from "../../prompts";
import AIGenerator from "./AiGenerator";
import { MessageContent } from "../../interfaces/MessageContent";

class FunctionGenerator extends AIGenerator{
    constructor(apiKey?: string){
        super(FUNCTION_PROMPT, apiKey);
    }
    async generateFunction(task:string, additionalMessages:MessageContent[]){
        const functionCode = await this.generateText(task ,additionalMessages);
        return functionCode;
    }
}

export default FunctionGenerator;