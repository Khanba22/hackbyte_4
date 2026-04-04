/**
 * Python Seed README Template
 * Generates documentation for the seeding system
 */

export interface PythonSeedReadmeTemplateOptions {
  models: Array<{
    name: string;
    tableName: string;
  }>;
  executionOrder: string[];
}

export function pythonSeedReadmeTemplate(options: PythonSeedReadmeTemplateOptions): string {
  const { models, executionOrder } = options;
  
  const modelList = models.map(m => `- **${m.name}** → \`${m.tableName}s\` table`).join('\n');
  const executionOrderList = executionOrder.map((m, i) => `${i + 1}. ${m}`).join('\n');

  return `# Database Seeding System

This directory contains scripts for seeding your database with test/sample data.

## 📁 Files

| File | Description |
|------|-------------|
| \`seed.py\` | Main seeder script - executes the seeding process |
| \`seed_models.py\` | SQLAlchemy model definitions for seeding |
| \`seed_config.json\` | **User-editable** configuration file |
| \`generate_seed_config.py\` | Regenerates default seed_config.json |

## 🚀 Quick Start

### 1. Generate Configuration (Optional)
If you need to regenerate the default configuration:
\`\`\`bash
python generate_seed_config.py
\`\`\`

### 2. Customize Configuration
Edit \`seed_config.json\` to customize:
- Number of rows per model
- Enum value distributions
- Foreign key constraints

### 3. Run the Seeder
\`\`\`bash
# Using default SQLite database
python seed.py

# With custom config file
python seed.py path/to/seed_config.json

# With custom database URL
python seed.py seed_config.json postgresql://user:pass@localhost/dbname

# Export generated data to JSON
python seed.py seed_config.json sqlite:///./app.db output.json
\`\`\`

## 📊 Available Models

${modelList}

## 🔄 Execution Order (Topologically Sorted)

Models are seeded in this order to respect foreign key dependencies:

${executionOrderList}

## ⚙️ Configuration Guide

### Global Settings

\`\`\`json
{
  "global": {
    "locale": "en",           // Faker locale for data generation
    "seed": 12345,            // Random seed for reproducibility (same seed = same data)
    "batchSize": 1000         // Batch size for database inserts
  }
}
\`\`\`

### Model Configuration

\`\`\`json
{
  "models": {
    "ModelName": {
      "count": 100,           // Number of rows to generate
      "strategy": "sequential",
      "enumDistributions": {  // Control enum value percentages (must sum to 100)
        "status": {
          "active": 70,
          "pending": 20,
          "inactive": 10
        }
      },
      "properties": { ... }
    }
  }
}
\`\`\`

### Property Types

#### String Properties
\`\`\`json
{
  "email": {
    "type": "String",
    "generator": "email"      // See available generators below
  }
}
\`\`\`

**Available String Generators:**
| Generator | Output Example |
|-----------|---------------|
| \`email\` | john.doe@example.com |
| \`uuid\` | 550e8400-e29b-41d4-a716-446655440000 |
| \`name\` | John Doe |
| \`firstName\` | John |
| \`lastName\` | Doe |
| \`username\` | johndoe123 |
| \`password\` | xK9#mP2$vL |
| \`phone\` | +1-555-123-4567 |
| \`address\` | 123 Main Street |
| \`city\` | New York |
| \`country\` | United States |
| \`url\` | https://example.com |
| \`imageUrl\` | https://picsum.photos/200 |
| \`paragraph\` | Lorem ipsum dolor sit amet... |
| \`title\` | The Quick Brown Fox |
| \`color\` | Blue |
| \`licensePlate\` | ABC-1234 |
| \`vehicleMake\` | Toyota |
| \`vehicleModel\` | Camry |
| \`lorem\` | (default) Random words |

#### Number Properties
\`\`\`json
{
  "price": {
    "type": "Number",
    "min": 0,
    "max": 1000,
    "decimals": 2
  }
}
\`\`\`

#### Boolean Properties
\`\`\`json
{
  "isActive": {
    "type": "Boolean",
    "trueProbability": 0.7    // 70% true, 30% false
  }
}
\`\`\`

#### Date Properties
\`\`\`json
{
  "createdAt": {
    "type": "Date"
    // Automatically generates appropriate dates based on field name
    // "birth" → past dates (18-80 years ago)
    // "deadline"/"expiry" → future dates
    // others → recent past dates
  }
}
\`\`\`

#### Reference (Foreign Key) Properties
\`\`\`json
{
  "userId": {
    "type": "Reference",
    "model": "User",
    "required": true,
    "constraints": [
      {
        "description": "Only select active users",
        "enabled": true,
        "when": {
          "field": "",           // Empty = always apply
          "operator": "==",
          "value": ""
        },
        "select": {
          "where": {
            "status": "active"   // Only select users where status = "active"
          }
        }
      }
    ]
  }
}
\`\`\`

### Constraint System

Constraints allow conditional foreign key selection using SQL-like WHERE clauses.

#### When Condition (Optional)
Controls when the constraint applies:

\`\`\`json
{
  "when": {
    "field": "status",         // Field in current model
    "operator": "==",          // ==, !=, >, <, >=, <=, in, not_in
    "value": "completed"       // Value to compare
  }
}
\`\`\`

#### Select Clause
Filters available foreign key references:

\`\`\`json
{
  "select": {
    "where": {
      "role": "driver",                    // Simple equality
      "isVerified": true,
      "rating": { "$gte": 4 },             // Comparison operators
      "status": { "$in": ["active", "online"] }
    }
  }
}
\`\`\`

**Available Operators:**
| Operator | Description |
|----------|-------------|
| \`$eq\` | Equals |
| \`$ne\` | Not equals |
| \`$gt\` | Greater than |
| \`$gte\` | Greater than or equal |
| \`$lt\` | Less than |
| \`$lte\` | Less than or equal |
| \`$in\` | Value in array |
| \`$nin\` | Value not in array |

### Self-Reference Support

For hierarchical data (e.g., categories with parent):

\`\`\`json
{
  "parentId": {
    "type": "Reference",
    "model": "Category",
    "selfReference": true,
    "nullProbability": 0.3,   // 30% will be root nodes (null parent)
    "maxDepth": 3
  }
}
\`\`\`

## 🎯 Example Configuration

\`\`\`json
{
  "_meta": {
    "description": "Database seeding configuration",
    "executionOrder": ["User", "Post", "Comment"]
  },
  "global": {
    "locale": "en",
    "seed": 12345,
    "batchSize": 1000
  },
  "models": {
    "User": {
      "count": 100,
      "enumDistributions": {
        "role": {
          "user": 80,
          "admin": 10,
          "moderator": 10
        }
      },
      "properties": {
        "email": { "type": "String", "generator": "email" },
        "isVerified": { "type": "Boolean", "trueProbability": 0.7 }
      }
    },
    "Post": {
      "count": 500,
      "properties": {
        "authorId": {
          "type": "Reference",
          "model": "User",
          "constraints": [{
            "enabled": true,
            "when": { "field": "", "operator": "==", "value": "" },
            "select": { "where": { "role": { "$in": ["user", "admin"] } } }
          }]
        }
      }
    }
  }
}
\`\`\`

## 🔧 Troubleshooting

### "No rows available" Error
**Cause:** Trying to reference a model before it's seeded.  
**Solution:** Check the \`executionOrder\` in your config.

### "No candidates match constraints" Warning
**Cause:** Constraints are too restrictive.  
**Solution:** The seeder falls back to the full pool. Adjust your constraints.

### UNIQUE Constraint Violation
**Cause:** Trying to insert duplicate values in a unique column.  
**Solution:** Reduce the count or ensure unique value generation.

### Reproducible Data
Set \`global.seed\` to a fixed number for consistent data across runs:
\`\`\`json
{ "global": { "seed": 12345 } }
\`\`\`

## 📚 Dependencies

Make sure you have these packages installed:
\`\`\`bash
pip install faker sqlalchemy
\`\`\`

For PostgreSQL:
\`\`\`bash
pip install psycopg2-binary
\`\`\`

For MySQL:
\`\`\`bash
pip install pymysql
\`\`\`
`;
}

