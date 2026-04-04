import { AutoScaleConfig } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

// Template as a constant string - loaded from separate template file
const AZURE_TERRAFORM_TEMPLATE = `# Azure Autoscaling Configuration - Terraform
# Provider: Azure
# Scaling Policy: \${SCALING_POLICY}

terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

variable "azure_resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
  default     = "\${AZURE_RESOURCE_GROUP}"
}

variable "azure_location" {
  description = "Azure location/region"
  type        = string
  default     = "\${AZURE_LOCATION}"
}

variable "azure_app_service_plan_name" {
  description = "Name of the App Service Plan"
  type        = string
  default     = "\${AZURE_APP_SERVICE_NAME}-plan"
}

variable "azure_app_service_name" {
  description = "Name of the App Service"
  type        = string
  default     = "\${AZURE_APP_SERVICE_NAME}"
}

variable "min_instances" {
  description = "Minimum number of instances"
  type        = number
  default     = \${MIN_INSTANCES}
}

variable "max_instances" {
  description = "Maximum number of instances"
  type        = number
  default     = \${MAX_INSTANCES}
}

variable "target_cpu_utilization" {
  description = "Target CPU utilization percentage"
  type        = number
  default     = \${TARGET_CPU_UTILIZATION}
}

variable "target_memory_utilization" {
  description = "Target memory utilization percentage"
  type        = number
  default     = \${TARGET_MEMORY_UTILIZATION}
}

variable "cooldown_period" {
  description = "Cooldown period in minutes"
  type        = number
  default     = \${COOLDOWN_PERIOD_MINUTES}
}

provider "azurerm" {
  features {}
}

# Resource Group
resource "azurerm_resource_group" "main" {
  name     = var.azure_resource_group_name
  location = var.azure_location

  tags = {
    Environment    = "Production"
    ScalingPolicy  = "\${SCALING_POLICY}"
  }
}

# App Service Plan
resource "azurerm_service_plan" "main" {
  name                = var.azure_app_service_plan_name
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  os_type             = "Linux"
  sku_name            = "P1v2"

  tags = {
    Environment = "Production"
  }
}

# App Service
resource "azurerm_linux_web_app" "main" {
  name                = var.azure_app_service_name
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_service_plan.main.location
  service_plan_id     = azurerm_service_plan.main.id

  site_config {
    application_stack {
      docker_image     = "nginx"
      docker_image_tag = "latest"
    }

    always_on = true
  }

  app_settings = {
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "false"
  }

  tags = {
    Environment = "Production"
  }
}

# Auto Scaling Settings
resource "azurerm_monitor_autoscale_setting" "main" {
  name                = "\${var.azure_app_service_name}-autoscale"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  target_resource_id  = azurerm_service_plan.main.id
  enabled             = true

  profile {
    name = "AutoScaleProfile"

    capacity {
      default = var.min_instances
      minimum = var.min_instances
      maximum = var.max_instances
    }

    rule {
      metric_trigger {
        metric_name        = "CpuPercentage"
        metric_resource_id = azurerm_service_plan.main.id
        time_grain         = "PT1M"
        statistic          = "Average"
        time_window        = "PT5M"
        time_aggregation   = "Average"
        operator           = "GreaterThan"
        threshold          = var.target_cpu_utilization
      }

      scale_action {
        direction = "Increase"
        type      = "ChangeCount"
        value     = "1"
        cooldown  = "PT\${COOLDOWN_PERIOD_MINUTES}M"
      }
    }

    rule {
      metric_trigger {
        metric_name        = "CpuPercentage"
        metric_resource_id = azurerm_service_plan.main.id
        time_grain         = "PT1M"
        statistic          = "Average"
        time_window        = "PT5M"
        time_aggregation   = "Average"
        operator           = "LessThan"
        threshold          = var.target_cpu_utilization - 10
      }

      scale_action {
        direction = "Decrease"
        type      = "ChangeCount"
        value     = "1"
        cooldown  = "PT\${COOLDOWN_PERIOD_MINUTES}M"
      }
    }

    rule {
      metric_trigger {
        metric_name        = "MemoryPercentage"
        metric_resource_id = azurerm_service_plan.main.id
        time_grain         = "PT1M"
        statistic          = "Average"
        time_window        = "PT5M"
        time_aggregation   = "Average"
        operator           = "GreaterThan"
        threshold          = var.target_memory_utilization
      }

      scale_action {
        direction = "Increase"
        type      = "ChangeCount"
        value     = "1"
        cooldown  = "PT\${COOLDOWN_PERIOD_MINUTES}M"
      }
    }
  }

  notification {
    email {
      send_to_subscription_administrator    = false
      send_to_subscription_co_administrator = false
      custom_emails                         = []
    }
  }
}

output "app_service_name" {
  description = "Name of the App Service"
  value       = azurerm_linux_web_app.main.name
}

output "app_service_url" {
  description = "URL of the App Service"
  value       = azurerm_linux_web_app.main.default_hostname
}

output "autoscale_setting_name" {
  description = "Name of the Auto Scale Setting"
  value       = azurerm_monitor_autoscale_setting.main.name
}
`;

export function azureAutoscalingTemplate(config: AutoScaleConfig): string {
  const cooldownMinutes = Math.floor((config.cooldownPeriod || 300) / 60);
  
  const variables: Record<string, string | number> = {
    SCALING_POLICY: config.scalingPolicy || "horizontal",
    AZURE_RESOURCE_GROUP: config.azureResourceGroup || "myResourceGroup",
    AZURE_LOCATION: config.azureLocation || "East US",
    AZURE_APP_SERVICE_NAME: config.azureAppServiceName || "${AZURE_APP_SERVICE_NAME}",
    MIN_INSTANCES: config.minInstances || 1,
    MAX_INSTANCES: config.maxInstances || 10,
    TARGET_CPU_UTILIZATION: config.targetCPUUtilization || 70,
    TARGET_MEMORY_UTILIZATION: config.targetMemoryUtilization || 80,
    COOLDOWN_PERIOD_MINUTES: cooldownMinutes,
  };

  // Process template by replacing variables
  let processed = AZURE_TERRAFORM_TEMPLATE;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
    processed = processed.replace(regex, String(value));
  });

  return processed;
}
