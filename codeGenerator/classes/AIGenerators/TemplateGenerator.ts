import AIGenerator from "./AiGenerator";
import { TEMPLATE_PROMPT } from "../../prompts";


class TemplateGenerator extends AIGenerator {
  constructor(apiKey?: string) {
    super(TEMPLATE_PROMPT, apiKey);
  }
}

export default TemplateGenerator;
