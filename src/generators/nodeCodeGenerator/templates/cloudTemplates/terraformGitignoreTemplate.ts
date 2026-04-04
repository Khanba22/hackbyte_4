// Terraform .gitignore template
const TERRAFORM_GITIGNORE_TEMPLATE = `# Local .terraform directories
**/.terraform/*

# .tfstate files
*.tfstate
*.tfstate.*

# Crash log files
crash.log
crash.*.log

# Exclude all .tfvars files, which might contain sensitive data
*.tfvars
*.tfvars.json

# Ignore override files
override.tf
override.tf.json
*_override.tf
*_override.tf.json

# Ignore CLI configuration files
.terraformrc
terraform.rc

# Ignore lock files (uncomment if using Terraform Cloud/Enterprise)
# .terraform.lock.hcl
`;

export function terraformGitignoreTemplate(): string {
  return TERRAFORM_GITIGNORE_TEMPLATE;
}

