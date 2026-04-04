export interface TaskInterface{
  taskInterfaceID: string,
  category: string,
  businessFunction: string,
  technicalSpecification: string,
  domainExpertiseRequired: string,
  businessImpact: string,
  implementationComplexity: string,
  modelsInvolved: string[],
  externalIntegrations: string[],
  performanceRequirements: string[],
  complianceConsiderations: string[]
}