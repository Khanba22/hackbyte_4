import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { MetaDataInterface, CloudProvider } from "@/interfaces";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { awsAutoscalingTemplate } from "../../templates/cloudTemplates/awsAutoscalingTemplate";
import { gcpAutoscalingTemplate } from "../../templates/cloudTemplates/gcpAutoscalingTemplate";
import { azureAutoscalingTemplate } from "../../templates/cloudTemplates/azureAutoscalingTemplate";
import { deployScriptTemplate } from "../../templates/cloudTemplates/deployScriptTemplate";
import { terraformVariablesTemplate } from "../../templates/cloudTemplates/terraformVariablesTemplate";
import { terraformOutputsTemplate } from "../../templates/cloudTemplates/terraformOutputsTemplate";
import { terraformGitignoreTemplate } from "../../templates/cloudTemplates/terraformGitignoreTemplate";
import { logM } from '@/managers/LogManager';

class CloudFactory extends CodeFactory {
  
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];
    
    // Only generate cloud config if autoscaling is enabled
    if (!this.metaData.autoScaleConfig || !this.metaData.autoScaleConfig.enabled) {
      logM.log('📦 [CloudFactory] Autoscaling is disabled, skipping cloud template generation');
      return codeDataArr;
    }

    const config = this.metaData.autoScaleConfig;
    logM.log(`📦 [CloudFactory] Generating Terraform configuration for ${config.cloudProvider} autoscaling`);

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

    logM.success(`✅ [CloudFactory] Generated ${codeDataArr.length} cloud configuration files`);
    return codeDataArr;
  }

}

export default CloudFactory;
