/**
 * Python Seed Script Template
 * Generates the main database seeding script for SQLAlchemy/Python
 */

export interface PythonSeedScriptTemplateOptions {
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
  enumDefinitions: Array<{
    name: string;
    values: string[];
  }>;
}

export function pythonSeedScriptTemplate(options: PythonSeedScriptTemplateOptions): string {
  const { models, executionOrder, enumDefinitions } = options;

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

    return `    {
        "name": "${model.name}",
        "tableName": "${model.tableName}",
        "properties": [
            ${propsDict}
        ],
        "dependencies": [
            ${depsDict || ''}
        ]
    }`;
  }).join(',\n');

  const executionOrderStr = executionOrder.map(m => `"${m}"`).join(', ');

  // Generate enum mapping for Python
  const enumMapEntries = enumDefinitions.map(e => {
    const enumName = e.name;
    return `    "${enumName}": ${enumName},`;
  }).join('\n');

  return `"""
Optimized SQLAlchemy Database Seeder
=====================================
Key optimizations:
1. Uses corrected seed_models (proper table names)
2. Pre-generates unique value pools before insertion
3. Proper FK resolution from database cache
4. Individual insert fallback with savepoints
5. Logging to file for debugging
"""

import json
import random
import re
import sys
import traceback
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict, List, Any, Optional, Union, Set
from faker import Faker
from sqlalchemy import create_engine, text, inspect
from sqlalchemy.orm import sessionmaker, Session

# Import models
from seed_models import Base, MODEL_MAP, get_model_class

# Initialize faker
fake = Faker()
LOG_FILE = Path(__file__).parent / "seed_logs.txt"


# Model definitions from code generation
MODEL_DEFINITIONS: List[Dict[str, Any]] = [
${modelsDict}
]

# Pre-calculated execution order (topologically sorted)
DEFAULT_EXECUTION_ORDER: List[str] = [${executionOrderStr}]


class OptimizedSeeder:
    """Optimized seeder with proper FK handling and unique value pools"""
    
    def __init__(self, config: Dict[str, Any], db_url: str = "sqlite:///./app.db"):
        self.config = config
        self.db_url = db_url
        self.engine = create_engine(db_url, echo=False)
        Base.metadata.create_all(self.engine)
        self.SessionLocal = sessionmaker(bind=self.engine)
        
        # Cache of valid IDs per model (from actual database)
        self.valid_ids: Dict[str, List[int]] = {}
        self.model_data: Dict[str, List[Dict]] = {}
        
        # Pre-generated unique value pools to avoid constraint violations
        self.unique_pools: Dict[str, Set[str]] = {}
        
        seed = config.get("global", {}).get("seed")
        if seed:
            Faker.seed(seed)
            random.seed(seed)
        
        self.log_file = open(LOG_FILE, 'w', encoding='utf-8')
        self.log(f"{'='*60}\\nSeeding started at {datetime.now().isoformat()}\\n{'='*60}")
    
    def log(self, msg: str, level: str = "INFO"):
        ts = datetime.now().strftime("%H:%M:%S.%f")[:-3]
        entry = f"[{ts}] [{level}] {msg}"
        self.log_file.write(entry + "\\n")
        self.log_file.flush()
        if level in ["ERROR", "WARN"]:
            print(msg)
    
    def __del__(self):
        if hasattr(self, 'log_file') and not self.log_file.closed:
            self.log_file.close()
    
    def _get_unique_value(self, field_key: str, generator_func) -> str:
        """Get a unique value from pool, generating new if needed"""
        if field_key not in self.unique_pools:
            self.unique_pools[field_key] = set()
        
        # Try up to 100 times to get a unique value
        for _ in range(100):
            value = str(generator_func())
            if value not in self.unique_pools[field_key]:
                self.unique_pools[field_key].add(value)
                return value
        
        # Fallback: append UUID suffix to guarantee uniqueness
        value = f"{generator_func()}_{fake.uuid4()[:8]}"
        self.unique_pools[field_key].add(value)
        return value
    
    def seed(self) -> Dict[str, Any]:
        """Execute seeding with proper FK management"""
        start = datetime.now()
        results = []
        
        print("🌱 Starting optimized database seeding...\\n")
        
        execution_order = self.config.get("_meta", {}).get("executionOrder", DEFAULT_EXECUTION_ORDER)
        
        session = self.SessionLocal()
        try:
            # Clear data in reverse order
            print("🧹 Clearing existing data...")
            for model_name in reversed(execution_order):
                self._clear_model(session, model_name)
            session.commit()
            
            # Seed in order
            for model_name in execution_order:
                # Refresh cache for all previously seeded models before generating new rows
                for seeded in [r["modelName"] for r in results]:
                    self._refresh_ids_cache(session, seeded)
                
                result = self._seed_model(session, model_name)
                results.append(result)
                self._refresh_ids_cache(session, model_name)
            
            duration = (datetime.now() - start).total_seconds() * 1000
            total = sum(r["rowCount"] for r in results)
            
            print(f"\\n✅ Seeding completed! Total: {total} rows in {duration:.0f}ms")
            return {"success": True, "totalRows": total, "duration": duration}
            
        except Exception as e:
            session.rollback()
            print(f"\\n❌ Seeding failed: {e}")
            self.log(traceback.format_exc(), "ERROR")
            raise
        finally:
            session.close()
    
    def _clear_model(self, session: Session, model_name: str):
        """Clear model data and reset sequence"""
        model_class = get_model_class(model_name)
        if not model_class:
            return
        try:
            count = session.query(model_class).delete()
            table = model_class.__tablename__
            try:
                session.execute(text(f"ALTER SEQUENCE IF EXISTS {table}_id_seq RESTART WITH 1"))
            except:
                pass
            session.commit()
            self.log(f"  ✓ Cleared {model_name} ({count} rows)")
        except Exception as e:
            session.rollback()
            self.log(f"  ⚠ Could not clear {model_name}: {e}", "WARN")
    
    def _refresh_ids_cache(self, session: Session, model_name: str):
        """Refresh valid IDs from actual database"""
        model_class = get_model_class(model_name)
        if not model_class:
            return
        
        key = model_name.lower()
        try:
            rows = session.query(model_class).all()
            self.valid_ids[key] = [row.id for row in rows]
            
            table_cols = {c.name for c in model_class.__table__.columns}
            self.model_data[key] = []
            for row in rows:
                data = {"id": row.id}
                for col in table_cols:
                    if hasattr(row, col):
                        val = getattr(row, col)
                        if hasattr(val, 'value'):
                            val = val.value
                        data[col] = val
                self.model_data[key].append(data)
            
            self.log(f"  → Cached {len(self.valid_ids[key])} IDs for {model_name}")
        except Exception as e:
            self.valid_ids[key] = []
            self.model_data[key] = []
            self.log(f"  ⚠ Failed to cache IDs for {model_name}: {e}", "WARN")
    
    def _seed_model(self, session: Session, model_name: str) -> Dict:
        """Seed a single model"""
        model_class = get_model_class(model_name)
        model_def = self._get_model_def(model_name)
        
        if not model_class or not model_def:
            print(f"  ⚠ Skipping {model_name}: not found")
            return {"modelName": model_name, "rowCount": 0, "success": False}
        
        model_config = self.config.get("models", {}).get(model_name, {})
        count = model_config.get("count", 100)
        
        print(f"📊 Seeding {model_name} ({count} rows)...")
        self.log(f"\\n{'='*60}\\n📊 Seeding {model_name} ({count} rows)")
        
        enum_dist = self._calc_enum_dist(model_config.get("enumDistributions", {}), count)
        table_cols = {c.name for c in model_class.__table__.columns}
        
        rows = []
        errors = []
        
        for i in range(count):
            try:
                row_data = self._generate_row(model_name, model_def, model_config, i, enum_dist)
                filtered = {k: v for k, v in row_data.items() if k in table_cols}
                rows.append(model_class(**filtered))
            except Exception as e:
                errors.append(f"Row {i}: {e}")
                self.log(f"  ❌ Row {i}: {e}", "ERROR")
        
        inserted = 0
        if rows:
            try:
                session.add_all(rows)
                session.flush()
                inserted = len(rows)
                session.commit()
                print(f"  ✓ Inserted {inserted} rows")
                self.log(f"  ✓ Inserted {inserted} rows")
            except Exception as e:
                session.rollback()
                self.log(f"  ❌ Batch insert failed: {str(e)[:200]}", "ERROR")
                inserted = self._insert_individually(session, rows, model_name)
        
        return {"modelName": model_name, "rowCount": inserted, "success": inserted > 0}
    
    def _insert_individually(self, session: Session, rows: List, model_name: str) -> int:
        """Insert rows one by one using savepoints"""
        inserted = 0
        for i, row in enumerate(rows):
            try:
                session.begin_nested()
                session.add(row)
                session.flush()
                session.commit()
                inserted += 1
            except Exception as e:
                session.rollback()
                if i < 3:
                    self.log(f"  ⚠ Row {i} failed: {str(e)[:150]}", "WARN")
        
        if inserted > 0:
            print(f"  → Recovered {inserted}/{len(rows)} rows")
            self.log(f"  → Recovered {inserted}/{len(rows)} rows")
        return inserted
    
    def _calc_enum_dist(self, dists: Dict, count: int) -> Dict[str, List[str]]:
        result = {}
        for field, dist in dists.items():
            values = []
            items = list(dist.items())
            assigned = 0
            for i, (v, pct) in enumerate(items):
                c = count - assigned if i == len(items) - 1 else int(count * pct / 100)
                values.extend([v] * c)
                assigned += c
            random.shuffle(values)
            result[field] = values
        return result
    
    def _to_snake(self, name: str) -> str:
        s1 = re.sub('(.)([A-Z][a-z]+)', r'\\1_\\2', name)
        return re.sub('([a-z0-9])([A-Z])', r'\\1_\\2', s1).lower()
    
    def _generate_row(self, model_name: str, model_def: Dict, config: Dict, 
                      idx: int, enum_dist: Dict) -> Dict:
        """Generate a row with proper FK resolution and unique values"""
        row = {}
        
        for prop in model_def.get("properties", []):
            name = prop["name"]
            snake_name = self._to_snake(name)
            prop_config = config.get("properties", {}).get(name, {})
            
            if name == "id" or prop.get("isArray"):
                continue
            
            if prop.get("enumValues") and name in enum_dist:
                val = enum_dist[name][idx % len(enum_dist[name])]
                row[snake_name] = self._to_enum(model_name, snake_name, val)
                continue
            
            val = self._gen_value(prop, prop_config, row, model_name, idx)
            if val is not None:
                row[snake_name] = val
        
        return row
    
    def _get_model_def(self, name: str) -> Optional[Dict]:
        return next((m for m in MODEL_DEFINITIONS if m["name"] == name), None)
    
    def _gen_value(self, prop: Dict, config: Dict, row: Dict, model: str, idx: int) -> Any:
        """Generate property value with unique handling"""
        if not prop.get("required") and random.random() < 0.2:
            return None
        
        ptype = prop["type"]
        is_unique = prop.get("unique", False)
        
        if ptype == "Reference":
            return self._gen_reference(prop, config, row, model)
        elif ptype == "String":
            if prop.get("enumValues"):
                val = random.choice(prop["enumValues"])
                return self._to_enum(model, prop["name"], val)
            return self._gen_string(prop, config, model, is_unique)
        elif ptype == "Number":
            return self._gen_number(prop, config)
        elif ptype == "Boolean":
            return random.random() < config.get("trueProbability", 0.5)
        elif ptype == "Date":
            return self._gen_date(prop, config)
        elif ptype == "File":
            prefix = config.get("prefix", "https://example.com/uploads/")
            return f"{prefix}{fake.uuid4()}.jpg"
        
        return None
    
    def _gen_reference(self, prop: Dict, config: Dict, row: Dict, model: str) -> Optional[int]:
        """Generate FK reference using cached valid IDs from database"""
        ref_model = prop.get("reference")
        if not ref_model:
            return None
        
        key = ref_model.lower()
        available_ids = self.valid_ids.get(key, [])
        available_data = self.model_data.get(key, [])
        
        if not available_ids:
            if prop.get("required"):
                raise ValueError(f"No {ref_model} rows available for required FK")
            return None
        
        # Apply constraints
        constraints = config.get("constraints", [])
        active = [c for c in constraints if c.get("enabled")]
        
        candidates = available_data[:]
        for c in active:
            where = c.get("select", {}).get("where", {})
            if where:
                candidates = [r for r in candidates if self._matches_where(r, where)]
        
        if not candidates:
            candidates = available_data
        
        if not candidates:
            if prop.get("required"):
                raise ValueError(f"No matching {ref_model} for constraints")
            return None
        
        return random.choice(candidates)["id"]
    
    def _matches_where(self, row: Dict, where: Dict) -> bool:
        """Check if row matches where conditions"""
        for field, cond in where.items():
            val = row.get(field)
            if isinstance(cond, dict):
                for op, cv in cond.items():
                    if op == "$eq" and val != cv:
                        return False
                    elif op == "$ne" and val == cv:
                        return False
            elif val != cond:
                return False
        return True
    
    def _gen_string(self, prop: Dict, config: Dict, model: str, is_unique: bool) -> str:
        """Generate string value with unique handling"""
        gen = config.get("generator") or prop.get("generator", "lorem")
        
        generators = {
            "email": fake.email, "uuid": fake.uuid4, "name": fake.name,
            "username": fake.user_name, "password": lambda: fake.password(12),
            "address": fake.street_address, "city": fake.city, "phone": fake.phone_number,
            "paragraph": fake.paragraph, "lorem": lambda: fake.sentence(3),
            "url": fake.url, "vehicleMake": fake.company
        }
        
        gen_func = generators.get(gen, generators["lorem"])
        
        if is_unique:
            field_key = f"{model}.{prop['name']}"
            return self._get_unique_value(field_key, gen_func)
        
        return str(gen_func())
    
    def _gen_number(self, prop: Dict, config: Dict) -> float:
        min_v = config.get("min", prop.get("min", 0))
        max_v = config.get("max", prop.get("max", 1000))
        dec = config.get("decimals", 0)
        if dec > 0:
            return round(random.uniform(min_v, max_v), dec)
        return random.randint(int(min_v), int(max_v))
    
    def _gen_date(self, prop: Dict, config: Dict) -> datetime:
        start = config.get("startDate")
        end = config.get("endDate")
        if start and end:
            return fake.date_between(
                datetime.strptime(start, "%Y-%m-%d"),
                datetime.strptime(end, "%Y-%m-%d")
            )
        return fake.date_between(datetime(2025, 1, 1), datetime(2025, 12, 31))
    
    def _to_enum(self, model: str, prop: str, val: str) -> Any:
        """Convert string to enum if needed"""
        try:
            model_class = get_model_class(model)
            if not model_class:
                return val
            
            snake = self._to_snake(prop)
            if hasattr(model_class, snake):
                col = getattr(model_class, snake)
                if hasattr(col, 'property') and col.property.columns:
                    col_type = col.property.columns[0].type
                    if hasattr(col_type, 'enum_class'):
                        for m in col_type.enum_class:
                            if m.value.lower() == str(val).lower():
                                return m
        except:
            pass
        return val


def main():
    """Main execution"""
    config_path = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).parent / "seed_config.json")
    db_url = sys.argv[2] if len(sys.argv) > 2 else "sqlite:///./app.db"
    export_file = sys.argv[3] if len(sys.argv) > 3 else None
    
    print(f"📁 Loading config from: {config_path}")
    print(f"🔗 Database URL: {db_url}\\n")
    
    if not Path(config_path).exists():
        print(f"❌ Config file not found: {config_path}")
        print("\\nRun the config generator first:")
        print("  python src/seed/generate_seed_config.py")
        sys.exit(1)
    
    with open(config_path, 'r', encoding='utf-8') as f:
        config = json.load(f)
    
    seeder = OptimizedSeeder(config, db_url)
    seeder.seed()


if __name__ == "__main__":
    main()
`;
}

