import { AutoScaleConfig } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

// Terraform variables template
const TERRAFORM_VARIABLES_TEMPLATE = `# Terraform Variables
# This file defines input variables for the Terraform configuration
# You can override these values by creating a terraform.tfvars file

variable "environment" {
  description = "Environment name (e.g., dev, staging, production)"
  type        = string
  default     = "production"
}

variable "tags" {
  description = "Tags to apply to all resources"
  type        = map(string)
  default = {
    Project     = "autoscaling-config"
    ManagedBy   = "terraform"
    Environment = "production"
  }
}
`;

export function terraformVariablesTemplate(config?: AutoScaleConfig): string {
  return TERRAFORM_VARIABLES_TEMPLATE;
}

