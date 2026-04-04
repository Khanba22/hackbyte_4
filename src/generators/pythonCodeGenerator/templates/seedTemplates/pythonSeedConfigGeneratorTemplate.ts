/**
 * Python Seed Configuration Generator Template
 * Generates a script that creates user-editable seeding configuration
 */

export interface PythonSeedConfigGeneratorTemplateOptions {
  models: Array<{
    name: string;
    tableName: string;
    properties: Array<{
      name: string;
      type: string;
      required: boolean;
      isArray?: boolean;
      reference?: string;
      enumValues?: unknown[];
      defaultValue?: unknown;
      min?: number;
      max?: number;
      minLength?: number;
      maxLength?: number;
      unique?: boolean;
      generator?: string;
    }>;
    dependencies: Array<{
      property: string;
      model: string;
      required: boolean;
      isArray: boolean;
    }>;
    enumDistributions?: Record<string, Record<string, number>>;
  }>;
  executionOrder: string[];
}

export function pythonSeedConfigGeneratorTemplate(options: PythonSeedConfigGeneratorTemplateOptions): string {
  const { models, executionOrder } = options;

  // Convert models to Python dict format
  const modelsDict = models.map(model => {
    const propsDict = model.properties.map(prop => {
      const propFields: string[] = [
        `"name": "${prop.name}"`,
        `"type": "${prop.type}"`,
        `"required": ${prop.required ? 'True' : 'False'}`,
      ];
      if (prop.isArray) propFields.push(`"isArray": True`);
      if (prop.reference) propFields.push(`"reference": "${prop.reference}"`);
      if (prop.enumValues) propFields.push(`"enumValues": ${JSON.stringify(prop.enumValues)}`);
      if (prop.unique) propFields.push(`"unique": True`);
      if (prop.generator) propFields.push(`"generator": "${prop.generator}"`);
      if (prop.min !== undefined) propFields.push(`"min": ${prop.min}`);
      if (prop.max !== undefined) propFields.push(`"max": ${prop.max}`);
      
      return `{${propFields.join(', ')}}`;
    }).join(',\n            ');

    const depsDict = model.dependencies.map(dep => {
      return `{"property": "${dep.property}", "model": "${dep.model}", "required": ${dep.required ? 'True' : 'False'}, "isArray": ${dep.isArray ? 'True' : 'False'}}`;
    }).join(',\n            ');

    let enumDistStr = 'None';
    if (model.enumDistributions) {
      const enumEntries = Object.entries(model.enumDistributions).map(([propName, dist]) => {
        const distEntries = Object.entries(dist).map(([val, pct]) => `"${val}": ${pct}`).join(', ');
        return `"${propName}": {${distEntries}}`;
      }).join(', ');
      enumDistStr = `{${enumEntries}}`;
    }

    return `    {
        "name": "${model.name}",
        "tableName": "${model.tableName}",
        "properties": [
            ${propsDict}
        ],
        "dependencies": [
            ${depsDict}
        ],
        "enumDistributions": ${enumDistStr}
    }`;
  }).join(',\n');

  const executionOrderStr = executionOrder.map(m => `"${m}"`).join(', ');

  return `"""
Seed Configuration Generator
============================
Analyzes models and generates user-editable seeding configuration
Run: python src/seed/generate_seed_config.py
"""

import json
import sys
from datetime import datetime
from typing import Dict, List, Any, Optional
from pathlib import Path


# Model definitions from code generation
MODEL_DEFINITIONS: List[Dict[str, Any]] = [
${modelsDict}
]

# Pre-calculated execution order (topologically sorted)
EXECUTION_ORDER: List[str] = [${executionOrderStr}]


def generate_seed_config() -> Dict[str, Any]:
    """Generate default seed configuration for all models"""
    config = {
        "_meta": {
            "description": "Database seeding configuration - Edit this file to customize seeding behavior",
            "generatedAt": datetime.now().isoformat(),
            "executionOrder": EXECUTION_ORDER,
        },
        "global": {
            "locale": "en",
            "seed": 12345,  # Fixed seed for reproducible data
            "batchSize": 1000,
        },
        "models": {},
    }

    for model_def in MODEL_DEFINITIONS:
        config["models"][model_def["name"]] = generate_model_config(model_def)

    return config


def generate_model_config(model_def: Dict[str, Any]) -> Dict[str, Any]:
    """Generate configuration for a single model"""
    model_config = {
        "count": 100,  # Default row count
        "strategy": "sequential",
        "properties": {},
    }

    # Add enum distributions if any enum properties exist
    if model_def.get("enumDistributions"):
        model_config["enumDistributions"] = model_def["enumDistributions"]

    # Generate property configurations
    for prop in model_def["properties"]:
        prop_config = generate_property_config(prop, model_def)
        if prop_config:
            model_config["properties"][prop["name"]] = prop_config

    return model_config


def generate_property_config(prop: Dict[str, Any], model_def: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Generate configuration for a single property"""
    config: Dict[str, Any] = {
        "type": prop["type"],
        "required": prop.get("required", False),
    }

    prop_type = prop["type"]

    if prop_type == "Reference":
        if prop.get("reference"):
            config["model"] = prop["reference"]
            config["constraints"] = generate_reference_constraints(prop, model_def)
            
            # Handle self-references
            if prop["reference"] == model_def["name"]:
                config["selfReference"] = True
                config["nullProbability"] = 0.3
                config["maxDepth"] = 3

    elif prop_type == "String":
        config["generator"] = prop.get("generator") or infer_string_generator(prop["name"], prop.get("unique"))

    elif prop_type == "Number":
        config["min"] = prop.get("min", 0)
        config["max"] = prop.get("max", 1000)
        config["decimals"] = 2

    elif prop_type == "Boolean":
        config["trueProbability"] = 0.5

    elif prop_type == "Date":
        # Date range is handled in the seeder
        pass

    elif prop_type == "File":
        config["generator"] = "url"
        config["prefix"] = "https://example.com/uploads/"

    # Handle default values
    if prop.get("defaultValue") is not None:
        config["defaultValue"] = prop["defaultValue"]
        config["useDefaultProbability"] = 0 if prop.get("required") else 0.3

    return config


def generate_reference_constraints(prop: Dict[str, Any], model_def: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Generate reference constraints placeholder"""
    return [
        {
            "description": f"Example: Only select {prop.get('reference')} where a condition is met",
            "enabled": False,
            "when": {
                "field": "",  # Field in current model
                "operator": "==",
                "value": "",
            },
            "select": {
                "where": {
                    # Add conditions for referenced model here
                    # Example: {"role": "driver"}
                },
            },
        },
    ]


def infer_string_generator(prop_name: str, is_unique: bool = False) -> str:
    """Infer the best string generator based on property name"""
    name = prop_name.lower()
    
    if "email" in name:
        return "email"
    if "username" in name or "user_name" in name:
        return "username"
    if "password" in name:
        return "password"
    if "phone" in name or "mobile" in name:
        return "phone"
    if "address" in name:
        return "address"
    if "city" in name:
        return "city"
    if "country" in name:
        return "country"
    if "name" in name and "username" not in name:
        return "name"
    if "firstname" in name or "first_name" in name:
        return "firstName"
    if "lastname" in name or "last_name" in name:
        return "lastName"
    if "url" in name or "link" in name or "website" in name:
        return "url"
    if any(x in name for x in ["image", "photo", "avatar", "picture"]):
        return "imageUrl"
    if any(x in name for x in ["description", "bio", "content"]):
        return "paragraph"
    if "title" in name:
        return "title"
    if "color" in name or "colour" in name:
        return "color"
    if "plate" in name or "license" in name:
        return "licensePlate"
    if any(x in name for x in ["make", "brand", "manufacturer"]):
        return "vehicleMake"
    if "model" in name:
        return "vehicleModel"
    if is_unique:
        return "uuid"
    
    return "lorem"


def main():
    """Main execution"""
    output_path = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).parent / "seed_config.json")
    
    print("🔧 Generating seed configuration...")
    
    config = generate_seed_config()
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(config, f, indent=2)
    
    print(f"✅ Configuration generated: {output_path}")
    print(f"📊 Models configured: {len(config['models'])}")
    print(f"🔄 Execution order: {' → '.join(config['_meta']['executionOrder'])}")
    print("")
    print("Next steps:")
    print("  1. Review and customize seed_config.json")
    print("  2. Adjust row counts and enum distributions")
    print("  3. Enable constraints for foreign keys")
    print("  4. Run: python src/seed/seed.py seed_config.json")


if __name__ == "__main__":
    main()
`;
}

