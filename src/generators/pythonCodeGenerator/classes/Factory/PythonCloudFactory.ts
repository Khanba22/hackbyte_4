import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { MetaDataInterface, CloudProvider } from "@/interfaces";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
// Import templates from nodeCodeGenerator (cloud configs are runtime-agnostic)
import { awsAutoscalingTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/awsAutoscalingTemplate";
import { gcpAutoscalingTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/gcpAutoscalingTemplate";
import { azureAutoscalingTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/azureAutoscalingTemplate";
import { deployScriptTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/deployScriptTemplate";
import { terraformVariablesTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/terraformVariablesTemplate";
import { terraformOutputsTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/terraformOutputsTemplate";
import { terraformGitignoreTemplate } from "../../../nodeCodeGenerator/templates/cloudTemplates/terraformGitignoreTemplate";
import { logM } from '@/managers/LogManager';

class PythonCloudFactory extends CodeFactory {
  
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];
    
    // Only generate cloud config if autoscaling is enabled
    if (!this.metaData.autoScaleConfig || !this.metaData.autoScaleConfig.enabled) {
      logM.log('📦 [PythonCloudFactory] Autoscaling is disabled, skipping cloud template generation');
      return codeDataArr;
    }

    const config = this.metaData.autoScaleConfig;
    logM.log(`📦 [PythonCloudFactory] Generating Terraform configuration for ${config.cloudProvider} autoscaling`);

    // Generate provider-specific Terraform templates
    switch (config.cloudProvider) {
      case CloudProvider.AWS:
        codeDataArr.push({
          fileName: "main.tf",
          filePath: "cloud/terraform",
          code: awsAutoscalingTemplate(config),
        });
        break;
      case CloudProvider.GCP:
        codeDataArr.push({
          fileName: "main.tf",
          filePath: "cloud/terraform",
          code: gcpAutoscalingTemplate(config),
        });
        break;
      case CloudProvider.AZURE:
        codeDataArr.push({
          fileName: "main.tf",
          filePath: "cloud/terraform",
          code: azureAutoscalingTemplate(config),
        });
        break;
    }

    // Generate Terraform variables file
    codeDataArr.push({
      fileName: "variables.tf",
      filePath: "cloud/terraform",
      code: terraformVariablesTemplate(config),
    });

    // Generate Terraform outputs file
    codeDataArr.push({
      fileName: "outputs.tf",
      filePath: "cloud/terraform",
      code: terraformOutputsTemplate(config),
    });

    // Generate .gitignore for terraform
    codeDataArr.push({
      fileName: ".gitignore",
      filePath: "cloud/terraform",
      code: terraformGitignoreTemplate(),
    });

    // Generate deployment script
    codeDataArr.push({
      fileName: "deploy-cloud.sh",
      filePath: "cloud",
      code: deployScriptTemplate(config.cloudProvider),
    });

    logM.success(`✅ [PythonCloudFactory] Generated ${codeDataArr.length} cloud configuration files`);
    return codeDataArr;
  }
}

export default PythonCloudFactory;
