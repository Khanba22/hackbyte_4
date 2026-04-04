import { AutoScaleConfig } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

// Terraform outputs template
const TERRAFORM_OUTPUTS_TEMPLATE = `# Terraform Outputs
# This file defines output values that will be displayed after terraform apply

output "configuration_summary" {
  description = "Summary of the autoscaling configuration"
  value = {
    provider                = "\${CLOUD_PROVIDER}"
    min_instances           = \${MIN_INSTANCES}
    max_instances           = \${MAX_INSTANCES}
    target_cpu_utilization = "\${TARGET_CPU_UTILIZATION}%"
    scaling_policy          = "\${SCALING_POLICY}"
  }
}

output "deployment_instructions" {
  description = "Instructions for deploying the configuration"
  value = "Run 'terraform apply' in the cloud/terraform directory to deploy"
}
`;

export function terraformOutputsTemplate(config: AutoScaleConfig): string {
  const variables: Record<string, string | number> = {
    CLOUD_PROVIDER: config.cloudProvider,
    MIN_INSTANCES: config.minInstances || 1,
    MAX_INSTANCES: config.maxInstances || 10,
    TARGET_CPU_UTILIZATION: config.targetCPUUtilization || 70,
    SCALING_POLICY: config.scalingPolicy || "horizontal",
  };

  // Process template by replacing variables
  let processed = TERRAFORM_OUTPUTS_TEMPLATE;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
    processed = processed.replace(regex, String(value));
  });

  return processed;
}

