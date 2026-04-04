# Python SQLAlchemy Relationship Algorithm Refactor

## Overview
A comprehensive plan to fix all database relationship edge cases and authentication route issues in the Python code generator.

---

## Edge Cases Identified

### 1. **Multiple FKs to Same Model (e.g., Employee with manager + representative → User)**
**Problem:** When a model has two properties referencing the same target model:
```
Employee:
  - manager: User  (FK)
  - representative: User  (FK)
```
Both create FKs to `User`, but:
- Back-relations on `User` need unique names (`manager_relation` vs `representative_relation`)
- Forward relations need correct `back_populates` pointing to the right back-relation
- The NAMING must be: `{property_name}_relation` to disambiguate (e.g., `manager_relation`, `representative_relation`)

**Current Issue:** The algorithm disambiguates by MODEL name when multiple models reference the same target, but NOT when the SAME model has multiple references to ONE target.

### 2. **Self-Referential Relationships (e.g., CreditTransaction.reference_txn → CreditTransaction)**
**Problem:** A model references itself:
```
CreditTransaction:
  - reference_txn: CreditTransaction
```
Requires:
- The forward FK: `reference_txn_id = Column(..., ForeignKey("credit_transaction.id"))`
- The forward relationship: `reference_txn = relationship("CreditTransaction", foreign_keys=[reference_txn_id], back_populates="reference_txn_relation")`
- The back relationship (on same model): `reference_txn_relation = relationship("CreditTransaction", foreign_keys=[reference_txn_id], remote_side=[...], back_populates="reference_txn")`

**Current Issue:** `remote_side` logic was added but may still cause direction conflicts.

### 3. **Implicit One-to-Many (e.g., LegalEntity.owners: Owner[])**
**Problem:** When a parent declares an array relationship without the child having an explicit back-reference:
```
LegalEntity:
  - owners: Owner[]  (Array)
```
The `Owner` model needs an IMPLICIT:
- Column: `legal_entity_id = Column(...)`
- Relationship: `legal_entity_relation = relationship("LegalEntity", back_populates="owners_relation")`

**Current Status:** `generateImplicitForeignKeys` exists but may have naming mismatches.

### 4. **Authentication Route Missing Required Fields**
**Problem:** The `RegisterInput` schema is hardcoded with only `email`, `password`, `username`. But the `User` model may have additional required fields (e.g., `role` with an Enum type) that are NOT nullable.

**Example:**
```python
# User model has:
role = Column(Enum(UserRole), nullable=False)

# But RegisterInput only has:
class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    username: str
# Missing: role!
```

This causes registration to fail because `role` is required but not provided.

**Solution:** 
- Dynamically generate `RegisterInput` based on the User model's required fields
- For Enum fields, default to the FIRST enum value in UPPERCASE

---

## Proposed Algorithm Refactor

### Phase 1: Consolidate Naming Convention

**Rule 1: FK Column Naming**
- Pattern: `{property_name}_id`
- Example: `manager_id`, `representative_id`, `reference_txn_id`

**Rule 2: Forward Relationship Naming**
- Pattern: `{property_name}` (without `_relation`)
- Example: `manager`, `representative`, `reference_txn`
- This is the ORM-friendly accessor

**Rule 3: Back Relationship Naming**
- Pattern: `{property_name}_relation`
- Example: `manager_relation`, `representative_relation`
- ALWAYS disambiguated by the PROPERTY name (not model name)

**Why Property Name?**
- If Employee has `manager: User` and `representative: User`, the back-relations on User MUST be unique: `manager_relation` and `representative_relation`
- Using model name (`employee_relation`) would conflict

### Phase 2: Rewrite `generateRelationship`

```typescript
export const generateRelationship = (
  property: ModelPropertyInterface,
  sourceModel: ModelInterface,
  allModels: ModelInterface[]
): { foreignKey: string; relationship: string } => {
  // ... validation ...

  const targetModelName = property.reference;
  const propertySnake = toSnakeCase(property.name);
  const fkColumnName = `${propertySnake}_id`;
  
  // The back_populates ALWAYS points to "{propertyName}_relation" on the target model
  const backPopulatesName = `${propertySnake}_relation`;
  
  // For array relationships (implicit one-to-many from child side)
  if (property.isArray) {
    const forwardRelName = `${propertySnake}_relation`;
    // The target (child) has an implicit FK back to source
    // Its relationship on target is named: `{sourceModel}_relation`
    const childBackPops = `${toSnakeCase(sourceModel.name)}_relation`;
    
    const relationship = `${forwardRelName} = relationship("${targetModelName}", back_populates="${childBackPops}")`;
    return { foreignKey: "", relationship };
  }
  
  // For singular references (many-to-one)
  const targetTable = toSnakeCase(targetModelName);
  const nullableFlag = property.required ? "False" : "True";
  const foreignKey = `${fkColumnName} = Column(Integer, ForeignKey("${targetTable}.id"), nullable=${nullableFlag})`;
  
  // Forward relationship uses property name (e.g., `manager`, not `manager_relation`)
  const forwardRelName = propertySnake;
  const relationship = `${forwardRelName} = relationship("${targetModelName}", foreign_keys=[${fkColumnName}], back_populates="${backPopulatesName}")`;
  
  return { foreignKey, relationship };
};
```

### Phase 3: Rewrite `generateBackRelationshipsForModel`

```typescript
export const generateBackRelationshipsForModel = (
  currentModel: ModelInterface,
  allModels: ModelInterface[]
): string[] => {
  const backRelationships: string[] = [];
  const currentModelName = currentModel.name;
  
  // Find all properties across all models that reference currentModel (non-array)
  for (const otherModel of allModels) {
    for (const prop of otherModel.properties) {
      if (prop.type !== ModelPropertyType.Reference || prop.isArray) continue;
      if (prop.reference !== currentModelName) continue;
      
      const propSnake = toSnakeCase(prop.name);
      const otherModelSnake = toSnakeCase(otherModel.name);
      const isSelfRef = otherModel.name === currentModelName;
      
      // Back-relation attribute name: {propertyName}_relation
      const attrName = `${propSnake}_relation`;
      
      // Back-populates points to the forward relation (which uses property name)
      const backPopulates = propSnake;
      
      // FK column on the referencing model
      const fkColumnName = `${propSnake}_id`;
      const fkTable = otherModelSnake;
      
      const parts = [
        `"${otherModel.name}"`,
        `foreign_keys=lambda: [Base.metadata.tables["${fkTable}"].c["${fkColumnName}"]]`,
        `back_populates="${backPopulates}"`
      ];
      
      if (isSelfRef) {
        // For self-refs, remote_side tells SQLAlchemy which end is the "one" side
        parts.push(`remote_side=lambda: [Base.metadata.tables["${fkTable}"].c["id"]]`);
      } else {
        parts.push(`cascade="all, delete-orphan"`);
      }
      
      backRelationships.push(`${attrName} = relationship(${parts.join(", ")})`);
    }
  }
  
  return backRelationships;
};
```

### Phase 4: Fix Authentication Routes

**Problem:** `RegisterInput` is hardcoded with only `email`, `password`, `username`.

**Solution:** Make `generateAuthSchemas` and `authServiceTemplate` dynamic based on User model.

#### 4.1 Update `PythonSchemaFactory.generateAuthSchemas()`

Pass the User model and dynamically add required fields:

```typescript
private generateAuthSchemas(userModel: ModelInterface | undefined): string {
  const additionalFields: string[] = [];
  const additionalDefaults: string[] = [];
  
  if (userModel) {
    for (const prop of userModel.properties) {
      // Skip id, email, password, username (already handled)
      if (['id', 'email', 'password', 'username'].includes(prop.name.toLowerCase())) continue;
      
      // Skip array/reference fields
      if (prop.isArray || prop.type === ModelPropertyType.Reference) continue;
      
      // Only add required fields that would cause registration to fail
      if (prop.required) {
        const fieldName = toSnakeCase(prop.name);
        const pydanticType = this.mapToPydanticType(prop);
        
        // For Enum properties, set a default to the FIRST enum value
        if (prop.enumValues && prop.enumValues.length > 0) {
          const firstEnumValue = prop.enumValues[0].toUpperCase();
          additionalFields.push(`    ${fieldName}: ${pydanticType} = "${firstEnumValue}"`);
          additionalDefaults.push(`${fieldName}="${firstEnumValue}"`);
        } else {
          additionalFields.push(`    ${fieldName}: ${pydanticType}`);
        }
      }
    }
  }
  
  const registerFields = [
    '    email: EmailStr',
    '    password: str',
    '    username: str',
    ...additionalFields
  ].join('\n');
  
  return `from pydantic import BaseModel, EmailStr
from .user_schema import UserRead

class TokenPayload(BaseModel):
    id: int
    email: EmailStr

class TokenRefreshResponse(BaseModel):
    accessToken: str

class TokenPair(BaseModel):
    user: UserRead
    accessToken: str
    refreshToken: str

class RegisterInput(BaseModel):
${registerFields}

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class GoogleAuthInput(BaseModel):
    token: str

class RefreshTokenInput(BaseModel):
    refreshToken: str
`;
}
```

#### 4.2 Update `authServiceTemplate` to use all fields

The auth service's `register_user` method needs to pass all fields from `RegisterInput` to the `User` constructor:

```typescript
// Inside authService template
// Instead of hardcoded:
new_user = User(
    email=data.email,
    password=hashed_password,
    username=data.username,
)

// Generate dynamically:
new_user = User(
    email=data.email,
    password=hashed_password,
    username=data.username,
    ${additionalFieldAssignments}  // e.g., role=data.role,
)
```

---

## Implementation Checklist

### Part 1: SQLAlchemy Relationship Algorithm ✅ COMPLETE
- [x] Update `generateRelationship` in `sqlalchemyUtils.ts`
  - [x] Ensure FK column is `{prop}_id`
  - [x] Forward relation is just `{prop}` 
  - [x] Back-populates points to `{prop}_relation`
- [x] Update `generateBackRelationshipsForModel`
  - [x] Attribute name is `{prop}_relation` (disambiguated by PROPERTY, not model)
  - [x] Handle self-refs with `remote_side` pointing to `id` column
  - [x] Handle multiple FKs from same model correctly
- [x] Update `generateImplicitForeignKeys`
  - [x] Ensure naming follows the same convention

### Part 2: Authentication Routes ✅ COMPLETE
- [x] Update `PythonSchemaFactory`
  - [x] Pass User model to `generateAuthSchemas`
  - [x] Dynamically add required fields to `RegisterInput`
  - [x] Default Enum fields to first value in UPPERCASE
- [x] Update `PythonAuthFactory`
  - [x] Extract additional required User model fields
  - [x] Pass fields to auth templates
- [x] Update `authServiceTemplate`
  - [x] Accept User model properties as parameter
  - [x] Dynamically generate User constructor with all required fields
- [x] Update all auth templates to use consistent `AuthTemplateOptions` interface
  - [x] authController.ts
  - [x] authRoutes.ts
  - [x] authService.ts
  - [x] jwtUtils.ts
  - [x] googleAuthService.ts
  - [x] passwordUtils.ts

### Part 3: Route Factory Updates (TODO if needed)
- [ ] Ensure routes use correct relationship names for nested responses
- [ ] Update any eager loading to use new relationship names

---

## Test Cases

### Test 1: Multiple FKs to Same Model
```
Model: Employee
  - manager: User (Required)
  - representative: User (Required)

Expected in User model:
  manager_relation = relationship("Employee", foreign_keys=..., back_populates="manager")
  representative_relation = relationship("Employee", foreign_keys=..., back_populates="representative")

Expected in Employee model:
  manager_id = Column(Integer, ForeignKey("user.id"), nullable=False)
  manager = relationship("User", foreign_keys=[manager_id], back_populates="manager_relation")
  representative_id = Column(Integer, ForeignKey("user.id"), nullable=False)
  representative = relationship("User", foreign_keys=[representative_id], back_populates="representative_relation")
```

### Test 2: Self-Referential
```
Model: CreditTransaction
  - reference_txn: CreditTransaction (Optional)

Expected:
  reference_txn_id = Column(Integer, ForeignKey("credit_transaction.id"), nullable=True)
  reference_txn = relationship("CreditTransaction", foreign_keys=[reference_txn_id], back_populates="reference_txn_relation")
  reference_txn_relation = relationship("CreditTransaction", foreign_keys=[reference_txn_id], remote_side=[id], back_populates="reference_txn")
```

### Test 3: Auth with Required Enum
```
Model: User
  - email: String (Required)
  - password: String (Required)
  - username: String (Required)
  - role: Enum["ADMIN", "USER", "MODERATOR"] (Required)

Expected RegisterInput:
  class RegisterInput(BaseModel):
      email: EmailStr
      password: str
      username: str
      role: str = "ADMIN"  # First enum value, uppercase
```
