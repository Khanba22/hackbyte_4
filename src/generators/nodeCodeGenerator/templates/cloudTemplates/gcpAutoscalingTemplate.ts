import { AutoScaleConfig } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

// Template as a constant string - loaded from separate template file
const GCP_TERRAFORM_TEMPLATE = `# GCP Autoscaling Configuration - Terraform
# Provider: GCP
# Scaling Policy: \${SCALING_POLICY}

terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

variable "gcp_project_id" {
  description = "GCP Project ID"
  type        = string
  default     = "\${GCP_PROJECT_ID}"
}

variable "gcp_zone" {
  description = "GCP Zone"
  type        = string
  default     = "\${GCP_ZONE}"
}

variable "gcp_service_name" {
  description = "GCP Service Name"
  type        = string
  default     = "\${GCP_SERVICE_NAME}"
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
  description = "Cooldown period in seconds"
  type        = number
  default     = \${COOLDOWN_PERIOD}
}

provider "google" {
  project = var.gcp_project_id
  zone    = var.gcp_zone
}

# Instance Group Manager
resource "google_compute_instance_group_manager" "main" {
  name               = "\${var.gcp_service_name}-igm"
  base_instance_name = var.gcp_service_name
  zone               = var.gcp_zone
  target_size        = var.min_instances

  version {
    instance_template = google_compute_instance_template.main.id
  }

  named_port {
    name = "http"
    port = 8080
  }

  auto_healing_policies {
    health_check      = google_compute_health_check.main.id
    initial_delay_sec = 300
  }
}

# Autoscaler
resource "google_compute_autoscaler" "main" {
  name   = "\${var.gcp_service_name}-autoscaler"
  zone   = var.gcp_zone
  target = google_compute_instance_group_manager.main.id

  autoscaling_policy {
    max_replicas    = var.max_instances
    min_replicas    = var.min_instances
    cooldown_period = var.cooldown_period

    cpu_utilization {
      target = var.target_cpu_utilization / 100.0
    }

    load_balancing_utilization {
      target = 0.8
    }
  }
}

# Instance Template (placeholder - needs actual instance configuration)
resource "google_compute_instance_template" "main" {
  name         = "\${var.gcp_service_name}-template"
  machine_type = "e2-medium"

  disk {
    source_image = "debian-cloud/debian-11"
    boot         = true
  }

  network_interface {
    network = "default"
    access_config {
      // Ephemeral public IP
    }
  }

  metadata = {
    startup-script = "#!/bin/bash\\n# Add your startup script here"
  }

  tags = ["http-server", "https-server"]
}

# Health Check
resource "google_compute_health_check" "main" {
  name               = "\${var.gcp_service_name}-health-check"
  check_interval_sec = 10
  timeout_sec        = 5
  healthy_threshold  = 2
  unhealthy_threshold = 3

  http_health_check {
    port         = 8080
    request_path = "/health"
  }
}

output "instance_group_manager_name" {
  description = "Name of the Instance Group Manager"
  value       = google_compute_instance_group_manager.main.name
}

output "autoscaler_name" {
  description = "Name of the Autoscaler"
  value       = google_compute_autoscaler.main.name
}
`;

export function gcpAutoscalingTemplate(config: AutoScaleConfig): string {
  const variables: Record<string, string | number> = {
    SCALING_POLICY: config.scalingPolicy || "horizontal",
    GCP_PROJECT_ID: config.gcpProjectId || "${GCP_PROJECT_ID}",
    GCP_ZONE: config.gcpZone || "us-central1-a",
    GCP_SERVICE_NAME: config.gcpServiceName || "${GCP_SERVICE_NAME}",
    MIN_INSTANCES: config.minInstances || 1,
    MAX_INSTANCES: config.maxInstances || 10,
    TARGET_CPU_UTILIZATION: config.targetCPUUtilization || 70,
    TARGET_MEMORY_UTILIZATION: config.targetMemoryUtilization || 80,
    COOLDOWN_PERIOD: config.cooldownPeriod || 300,
  };

  // Process template by replacing variables
  let processed = GCP_TERRAFORM_TEMPLATE;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
    processed = processed.replace(regex, String(value));
  });

  return processed;
}
