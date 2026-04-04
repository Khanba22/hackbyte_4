import { AutoScaleConfig } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

// Template as a constant string - loaded from separate template file
const AWS_TERRAFORM_TEMPLATE = `# AWS Autoscaling Configuration - Terraform
# Provider: AWS
# Scaling Policy: \${SCALING_POLICY}

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "aws_region" {
  description = "AWS region for resources"
  type        = string
  default     = "\${AWS_REGION}"
}

variable "autoscaling_group_name" {
  description = "Name of the Auto Scaling Group"
  type        = string
  default     = "\${AWS_AUTOSCALING_GROUP_NAME}"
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

variable "cooldown_period" {
  description = "Cooldown period in seconds"
  type        = number
  default     = \${COOLDOWN_PERIOD}
}

variable "load_balancer_arn" {
  description = "ARN of the load balancer (optional)"
  type        = string
  default     = "\${AWS_LOAD_BALANCER_ARN}"
}

provider "aws" {
  region = var.aws_region
}

# Auto Scaling Group
resource "aws_autoscaling_group" "main" {
  name                      = var.autoscaling_group_name
  min_size                  = var.min_instances
  max_size                  = var.max_instances
  desired_capacity          = var.min_instances
  health_check_type         = "ELB"
  health_check_grace_period = 300
  termination_policies      = ["Default"]
  
  \${LOAD_BALANCER_BLOCK}

  tag {
    key                 = "Name"
    value               = var.autoscaling_group_name
    propagate_at_launch = true
  }

  tag {
    key                 = "Environment"
    value               = "Production"
    propagate_at_launch = true
  }

  tag {
    key                 = "ScalingPolicy"
    value               = "\${SCALING_POLICY}"
    propagate_at_launch = true
  }
}

# Target Tracking Scaling Policy
resource "aws_autoscaling_policy" "target_tracking" {
  name                   = "\${var.autoscaling_group_name}-target-tracking"
  autoscaling_group_name = aws_autoscaling_group.main.name
  policy_type            = "TargetTrackingScaling"

  target_tracking_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ASGAverageCPUUtilization"
    }

    target_value     = var.target_cpu_utilization
    scale_in_cooldown  = var.cooldown_period
    scale_out_cooldown = var.cooldown_period
  }
}

output "autoscaling_group_name" {
  description = "Name of the Auto Scaling Group"
  value       = aws_autoscaling_group.main.name
}

output "autoscaling_group_arn" {
  description = "ARN of the Auto Scaling Group"
  value       = aws_autoscaling_group.main.arn
}
`;

export function awsAutoscalingTemplate(config: AutoScaleConfig): string {
  const variables: Record<string, string | number> = {
    SCALING_POLICY: config.scalingPolicy || "horizontal",
    AWS_REGION: config.awsRegion || "us-east-1",
    AWS_AUTOSCALING_GROUP_NAME: config.awsAutoScalingGroupName || "${AWS_AUTOSCALING_GROUP_NAME}",
    AWS_LOAD_BALANCER_ARN: config.awsLoadBalancerArn || "${AWS_LOAD_BALANCER_ARN}",
    MIN_INSTANCES: config.minInstances || 1,
    MAX_INSTANCES: config.maxInstances || 10,
    TARGET_CPU_UTILIZATION: config.targetCPUUtilization || 70,
    COOLDOWN_PERIOD: config.cooldownPeriod || 300,
  };

  // Add load balancer block if ARN is provided
  const loadBalancerBlock = config.awsLoadBalancerArn
    ? `target_group_arns = ["${config.awsLoadBalancerArn}"]`
    : "# target_group_arns = [] # Add load balancer ARN if needed";

  variables.LOAD_BALANCER_BLOCK = loadBalancerBlock;

  // Process template by replacing variables
  let processed = AWS_TERRAFORM_TEMPLATE;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
    processed = processed.replace(regex, String(value));
  });

  return processed;
}
