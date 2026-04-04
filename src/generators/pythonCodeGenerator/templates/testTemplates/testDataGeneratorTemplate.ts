/**
 * Python Test Data Generator Template
 * Generates Faker-based data generation utilities for Python
 */

export interface PythonDataGeneratorOptions {
    models: Array<{
        name: string;
        route: string;
        properties: Array<{
            name: string;
            type: string;
            required: boolean;
            isArray?: boolean;
            reference?: string;
            enumValues?: unknown[];
            min?: number;
            max?: number;
            minLength?: number;
            maxLength?: number;
            match?: string;
            unique?: boolean;
        }>;
        dependencies: Array<{
            property: string;
            model: string;
            required: boolean;
            isArray: boolean;
        }>;
    }>;
}

export function pythonTestDataGeneratorTemplate({ models }: PythonDataGeneratorOptions): string {
    // Note: We no longer embed modelsJson here - it will be written to a separate file
    // and loaded via json.load() which correctly converts true/false to True/False

    return `# =============================================================
# Test Data Generator Module
# =============================================================
# Uses Faker to generate realistic test data based on property types
# =============================================================

import random
import string
import time
import re
import base64
import json
import os
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Union
from faker import Faker

fake = Faker()

# Load model configurations from JSON file
# Python's json.load() correctly converts JSON true/false to Python True/False
_models_file_path = os.path.join(os.path.dirname(__file__), "models.json")
with open(_models_file_path, "r", encoding="utf-8") as _models_file:
    MODELS: List[Dict[str, Any]] = json.load(_models_file)


def initialize_faker(seed: Optional[int] = None) -> None:
    """Initialize faker with a seed for reproducible tests"""
    if seed is not None:
        Faker.seed(seed)
        random.seed(seed)


def generate_unique_suffix() -> str:
    """Generate a unique identifier suffix"""
    return f"{int(time.time() * 1000)}_{fake.pystr(min_chars=6, max_chars=6)}"


def generate_property_value(
    property_config: Dict[str, Any],
    model_name: str,
    iteration: int,
    is_update: bool,
    context: Dict[str, Any]
) -> Any:
    """Generate valid test data for a property based on its type and constraints"""
    
    # Skip optional fields during updates sometimes
    if is_update and not property_config.get("required") and random.choice([True, False]):
        return None

    property_type = property_config.get("type", "String")
    prop_name = property_config.get("name", "").lower()
    value = None

    # Handle polymorphic type fields first (they need to be set before ID fields)
    if prop_name in ("likeabletype", "reportabletype", "targettype"):
        # Generate a valid enum value for the type
        enum_values = property_config.get("enumValues", [])
        if enum_values:
            # Store in context for use by the corresponding ID field
            raw_value = enum_values[iteration % len(enum_values)]
            # Convert to uppercase to match schema validation
            if isinstance(raw_value, str):
                value = raw_value.strip().upper().replace(" ", "_").replace("-", "_")
            else:
                value = str(raw_value).upper()
            context[f"current_{prop_name}"] = value
        else:
            # Default values if no enum
            defaults = {
                "likeabletype": "POST",
                "reportabletype": "USER",
                "targettype": "USER"
            }
            value = defaults.get(prop_name, "POST")
            context[f"current_{prop_name}"] = value
    elif property_type == "String":
        value = generate_string_value(property_config, iteration)
    elif property_type in ("Number", "Integer", "Float"):
        value = generate_number_value(property_config, iteration)
    elif property_type == "Boolean":
        value = generate_boolean_value()
    elif property_type == "Date":
        value = generate_date_value(property_config)
    elif property_type == "File":
        value = generate_file_value()
    elif property_type == "Reference":
        value = generate_reference_value(property_config, context, iteration, model_name)
    else:
        value = None

    if property_config.get("isArray") and not isinstance(value, list):
        return [value] if value is not None else []

    return value


def generate_string_value(property_config: Dict[str, Any], iteration: int) -> str:
    """Generate a string value based on property constraints"""
    name = property_config.get("name", "").lower()
    enum_values = property_config.get("enumValues", [])

    # Handle enum values - always use the first value for consistency
    if enum_values:
        value = enum_values[0]
        if isinstance(value, str):
            return value.strip().upper().replace(" ", "_").replace("-", "_")
        return str(value)

    # Generate based on property name patterns
    if "email" in name:
        email = fake.email().replace("@", f"+test{iteration}_{generate_unique_suffix()}@")
        return apply_string_constraints(email, property_config)

    if "username" in name or "user_name" in name:
        username = fake.user_name() + generate_unique_suffix()
        return apply_string_constraints(username, property_config)

    if "password" in name:
        return f"Test@1{fake.password(length=10, special_chars=False)}"

    if "phone" in name or "mobile" in name:
        return fake.phone_number()

    if "address" in name:
        return fake.street_address()

    if "city" in name:
        return fake.city()

    if "country" in name:
        return fake.country()

    if "url" in name or "link" in name or "website" in name:
        return fake.url()

    if "description" in name or "content" in name or "bio" in name:
        text = fake.paragraph()
        return apply_string_constraints(text, property_config)

    if "title" in name or "name" in name:
        text = f"{fake.words(nb=3)}_{generate_unique_suffix()}"
        if isinstance(text, list):
            text = " ".join(text) + f"_{generate_unique_suffix()}"
        return apply_string_constraints(text, property_config)

    if "image" in name or "photo" in name or "avatar" in name:
        return fake.image_url()

    if "code" in name or name.endswith("id") or "identifier" in name:
        unique = property_config.get("unique", False)
        base = fake.pystr(min_chars=10, max_chars=10)
        return f"{base}_{generate_unique_suffix()}" if unique else base

    if "status" in name or "state" in name:
        return random.choice(["active", "pending", "completed", "cancelled"])

    # Default string generation
    value = f"{fake.word()}_{generate_unique_suffix()}"
    if property_config.get("unique"):
        value = f"{value}_{fake.pystr(min_chars=8, max_chars=8)}"

    return apply_string_constraints(value, property_config)


def apply_string_constraints(value: str, property_config: Dict[str, Any]) -> str:
    """Apply string constraints (min/max length, pattern matching)"""
    result = value
    match_pattern = property_config.get("match")
    max_length = property_config.get("maxLength")
    min_length = property_config.get("minLength")

    # Handle regex pattern
    if match_pattern:
        try:
            regex = re.compile(match_pattern)
            if not regex.match(result):
                result = fake.pystr(min_chars=min_length or 8, max_chars=max_length or 20)
        except re.error:
            pass

    # Apply max length
    if max_length and len(result) > max_length:
        result = result[:max_length]

    # Apply min length
    if min_length and len(result) < min_length:
        result = result.ljust(min_length, fake.pystr(min_chars=1, max_chars=1))

    return result


def generate_number_value(property_config: Dict[str, Any], iteration: int) -> int:
    """Generate a number value based on property constraints - always returns int to match schema"""
    name = property_config.get("name", "").lower()
    min_val = property_config.get("min", 0)
    max_val = property_config.get("max", 1000000)

    if "rating" in name:
        return random.randint(0, 5)

    if "price" in name or "amount" in name:
        return random.randint(max(int(min_val), 1), min(int(max_val), 10000))

    if "quantity" in name or "count" in name:
        return random.randint(max(int(min_val), 1), min(int(max_val), 100))

    if "age" in name:
        return random.randint(max(int(min_val), 1), min(int(max_val), 120))

    return random.randint(int(min_val), int(max_val))


def generate_boolean_value() -> bool:
    """Generate a boolean value"""
    return random.choice([True, False])


def generate_date_value(property_config: Dict[str, Any]) -> str:
    """Generate a date value"""
    name = property_config.get("name", "").lower()

    if "birth" in name or "dob" in name:
        date = fake.date_of_birth(minimum_age=18, maximum_age=80)
        return date.isoformat()

    if "created" in name or "updated" in name:
        date = fake.date_time_between(start_date="-30d", end_date="now")
        return date.isoformat()

    if "delivery" in name or "deadline" in name or "expiry" in name or "due" in name:
        date = fake.date_time_between(start_date="now", end_date="+1y")
        return date.isoformat()

    date = fake.date_time_between(start_date="-1y", end_date="now")
    return date.isoformat()


def generate_file_value() -> str:
    """Generate a file path value"""
    return f"test-file-{generate_unique_suffix()}.txt"


def generate_reference_value(
    property_config: Dict[str, Any],
    context: Dict[str, Any],
    iteration: int,
    model_name: str = ""
) -> Optional[str]:
    """Generate a reference value (foreign key)"""
    prop_name = property_config.get("name", "").lower()
    
    # Handle polymorphic relationships
    # These require the type field to be generated first, then use that to determine the reference
    polymorphic_mappings = {
        "likeableid": ("likeabletype", {"POST": "post", "COMMENT": "comment"}),
        "reportableid": ("reportabletype", {"USER": "user", "POST": "post", "COMMENT": "comment"}),
        "targetid": ("targettype", {"USER": "user", "POST": "post", "COMMENT": "comment"})
    }
    
    if prop_name in polymorphic_mappings:
        type_field_name, type_mappings = polymorphic_mappings[prop_name]
        # Get the type value from context (should be set when generating the type field)
        polymorphic_type = context.get(f"current_{type_field_name}", None)
        
        if polymorphic_type:
            # Map the type to the actual model name
            reference = type_mappings.get(polymorphic_type.upper(), None)
            if reference:
                ref_key = reference.lower()
                foreign_key_pool = context.get("foreign_key_pool", {})
                available_ids = foreign_key_pool.get(ref_key, [])
                
                if available_ids:
                    index = iteration % len(available_ids)
                    return str(available_ids[index])
        
        # If no type or no IDs available, try to use a default
        if property_config.get("required"):
            # Try to find any available ID from possible models
            foreign_key_pool = context.get("foreign_key_pool", {})
            for model_name in type_mappings.values():
                available_ids = foreign_key_pool.get(model_name.lower(), [])
                if available_ids:
                    index = iteration % len(available_ids)
                    return str(available_ids[index])
            
            raise ValueError(f"No available foreign key for required polymorphic reference: {prop_name}")
        return None
    
    # Standard reference handling
    reference = property_config.get("reference")
    if not reference:
        return None

    ref_key = reference.lower()
    foreign_key_pool = context.get("foreign_key_pool", {})
    available_ids = foreign_key_pool.get(ref_key, [])

    if not available_ids:
        if property_config.get("required"):
            raise ValueError(f"No available foreign key for required reference: {reference}")
        return None

    index = iteration % len(available_ids)
    return str(available_ids[index])


def generate_valid_payload(
    model: Dict[str, Any],
    context: Dict[str, Any],
    iteration: int,
    is_update: bool = False
) -> Dict[str, Any]:
    """Generate a complete valid payload for a model"""
    payload = {}
    
    # Separate properties into polymorphic type fields and others
    # Type fields must be processed first so their values are available for ID fields
    properties = model.get("properties", [])
    polymorphic_type_fields = []
    other_properties = []
    
    for prop in properties:
        prop_name = prop.get("name", "").lower()
        if prop_name in ("likeabletype", "reportabletype", "targettype"):
            polymorphic_type_fields.append(prop)
        else:
            other_properties.append(prop)
    
    # Process polymorphic type fields first
    for property_config in polymorphic_type_fields:
        value = generate_property_value(
            property_config,
            model.get("name", ""),
            iteration,
            is_update,
            context
        )
        if value is not None:
            prop_name = property_config.get("name")
            payload[prop_name] = value
    
    # Then process all other properties
    for property_config in other_properties:
        value = generate_property_value(
            property_config,
            model.get("name", ""),
            iteration,
            is_update,
            context
        )
        if value is not None:
            prop_name = property_config.get("name")
            prop_type = property_config.get("type")
            
            # For Reference types, use {name} to match schema naming (no _id suffix)
            if prop_type == "Reference":
                # Keep prop_name as-is (no _id suffix)
                # Also convert to int for foreign keys
                if isinstance(value, str) and value.isdigit():
                    value = int(value)
            
            payload[prop_name] = value

    return payload


class InvalidDataGenerators:
    """Generators for invalid/malicious test data"""

    @staticmethod
    def wrong_type(property_config: Dict[str, Any]) -> Any:
        """Generate wrong data type for a property"""
        property_type = property_config.get("type", "String")
        
        if property_type == "String":
            return random.randint(1, 1000)  # Return number instead of string
        elif property_type == "Number":
            return fake.word()  # Return string instead of number
        elif property_type == "Boolean":
            return "not-a-boolean"  # Return string instead of boolean
        elif property_type == "Date":
            return "invalid-date-format"  # Invalid date string
        elif property_type == "Reference":
            return random.randint(-1000, -1)  # Negative/invalid ID
        return None

    @staticmethod
    def invalid_enum(property_config: Dict[str, Any]) -> str:
        """Generate invalid enum value"""
        return f"INVALID_ENUM_VALUE_{fake.pystr(min_chars=8, max_chars=8)}"

    @staticmethod
    def below_min(property_config: Dict[str, Any]) -> Union[int, str]:
        """Generate value violating min constraint"""
        property_type = property_config.get("type", "String")
        
        if property_type == "Number" and property_config.get("min") is not None:
            return property_config["min"] - random.randint(1, 100)
        
        if property_type == "String" and property_config.get("minLength") is not None:
            length = max(0, property_config["minLength"] - 1)
            return fake.pystr(min_chars=length, max_chars=length) if length > 0 else ""
        
        return ""

    @staticmethod
    def above_max(property_config: Dict[str, Any]) -> Union[int, str]:
        """Generate value violating max constraint"""
        property_type = property_config.get("type", "String")
        
        if property_type == "Number" and property_config.get("max") is not None:
            return property_config["max"] + random.randint(1, 100)
        
        if property_type == "String" and property_config.get("maxLength") is not None:
            length = property_config["maxLength"] + random.randint(10, 50)
            return fake.pystr(min_chars=length, max_chars=length)
        
        return fake.paragraph(nb_sentences=20)

    @staticmethod
    def sql_injection() -> str:
        """Generate SQL injection attempt"""
        injections = [
            "'; DROP TABLE users; --",
            "1' OR '1'='1",
            "admin'--",
            "' UNION SELECT * FROM users--",
            "'; INSERT INTO users VALUES ('hacker', 'hacked'); --",
            "1; DELETE FROM orders WHERE 1=1; --",
        ]
        return random.choice(injections)

    @staticmethod
    def xss_attempt() -> str:
        """Generate XSS attempt"""
        xss_payloads = [
            "<script>alert('XSS')</script>",
            "<img src=x onerror=alert('XSS')>",
            "<svg onload=alert('XSS')>",
            "javascript:alert('XSS')",
            "<body onload=alert('XSS')>",
            "<script>alert('XSS')</script>",
        ]
        return random.choice(xss_payloads)

    @staticmethod
    def invalid_reference() -> str:
        """Generate invalid reference ID"""
        invalid_refs = [
            f"non-existent-id-{fake.pystr(min_chars=24, max_chars=24)}",
            fake.pystr(min_chars=24, max_chars=24),
            "000000000000000000000000",
            "invalid",
            "",
        ]
        return random.choice(invalid_refs)

    @staticmethod
    def fabricated_token() -> str:
        """Generate fabricated JWT token"""
        header = base64.b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).decode()
        payload_data = {
            "sub": fake.uuid4(),
            "email": fake.email(),
            "iat": int(time.time()),
            "exp": int(time.time()) + 3600,
        }
        payload = base64.b64encode(json.dumps(payload_data).encode()).decode()
        signature = fake.pystr(min_chars=43, max_chars=43)
        return f"{header}.{payload}.{signature}"

    @staticmethod
    def expired_token() -> str:
        """Generate expired token"""
        header = base64.b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).decode()
        payload_data = {
            "sub": fake.uuid4(),
            "email": fake.email(),
            "iat": int(time.time()) - 7200,
            "exp": int(time.time()) - 3600,  # Expired 1 hour ago
        }
        payload = base64.b64encode(json.dumps(payload_data).encode()).decode()
        signature = fake.pystr(min_chars=43, max_chars=43)
        return f"{header}.{payload}.{signature}"


invalid_generators = InvalidDataGenerators()


def get_model_config(model_name: str) -> Optional[Dict[str, Any]]:
    """Get model configuration by name"""
    for model in MODELS:
        if model.get("name", "").lower() == model_name.lower():
            return model
    return None


def get_models_sorted_by_dependencies() -> List[Dict[str, Any]]:
    """Get models sorted by dependencies (leaf models first)"""
    sorted_models: List[Dict[str, Any]] = []
    visited: set = set()
    visiting: set = set()

    def visit(model: Dict[str, Any]) -> None:
        key = model.get("name", "").lower()
        
        if key in visited:
            return
        if key in visiting:
            raise ValueError(f"Circular dependency detected involving model: {model.get('name')}")

        visiting.add(key)

        # Visit dependencies first
        for dep in model.get("dependencies", []):
            dep_model = get_model_config(dep.get("model", ""))
            if dep_model:
                visit(dep_model)

        visiting.discard(key)
        visited.add(key)
        sorted_models.append(model)

    for model in MODELS:
        visit(model)

    return sorted_models
`;
}

