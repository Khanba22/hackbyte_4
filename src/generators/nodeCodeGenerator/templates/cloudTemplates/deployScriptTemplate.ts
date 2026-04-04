import { CloudProvider } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

// Deployment script template - loaded from separate template file
const DEPLOY_SCRIPT_TEMPLATE = `#!/bin/bash
# Cloud Deployment Script - Terraform
# Generated autoscaling configuration deployment
# Provider: \${CLOUD_PROVIDER}

set -e

echo "🚀 Deploying autoscaling configuration to \${CLOUD_PROVIDER} using Terraform..."

# Check if Terraform is installed
if ! command -v terraform &> /dev/null; then
    echo "❌ Terraform is not installed. Please install it first: https://www.terraform.io/downloads"
    exit 1
fi

# Initialize Terraform
echo "📦 Initializing Terraform..."
terraform init

# Validate Terraform configuration
echo "✔️  Validating Terraform configuration..."
terraform validate

# Plan Terraform deployment
echo "📋 Planning Terraform deployment..."
terraform plan

# Apply Terraform configuration
echo "🚀 Applying Terraform configuration..."
read -p "Do you want to proceed with the deployment? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "❌ Deployment cancelled"
    exit 1
fi

terraform apply -auto-approve

echo ""
echo "✅ \${CLOUD_PROVIDER} Autoscaling configuration deployed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Verify the resources in your \${CLOUD_PROVIDER} console"
echo "2. Monitor the autoscaling behavior"
echo "3. To destroy resources, run: terraform destroy"
echo ""
echo "💡 Useful commands:"
echo "   - terraform show          # Show current state"
echo "   - terraform output        # Show outputs"
echo "   - terraform destroy       # Destroy all resources"
`;

export function deployScriptTemplate(cloudProvider: CloudProvider): string {
  const variables: Record<string, string> = {
    CLOUD_PROVIDER: cloudProvider,
  };

  // Process template by replacing variables
  let processed = DEPLOY_SCRIPT_TEMPLATE;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
    processed = processed.replace(regex, String(value));
  });

  return processed;
}

