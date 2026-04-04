import AIGenerator from "./AiGenerator";
import { TEMPLATE_PROMPT } from "@/generators/coreGenerator/prompts/templatePrompt";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";


class TemplateGenerator extends AIGenerator {
  constructor(modelConfig?: ModelConfig) {
    super(TEMPLATE_PROMPT, undefined, modelConfig);
  }
}

export default TemplateGenerator;
