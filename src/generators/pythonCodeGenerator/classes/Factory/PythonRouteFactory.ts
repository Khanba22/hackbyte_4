import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import CodeFactory from "./CodeFactory";
import { toSnakeCase } from "@/generators/pythonCodeGenerator/utils/normalise";

/**
 * Configuration for generating Python/FastAPI routes.
 */
interface PythonRouteConfig {
  modelName: string;
  modelNameLower: string;
  model: ModelInterface; // Passed fully to access properties for filter params
  hasAuthentication: boolean;
}

class PythonRouteFactory extends CodeFactory {
  /**
   * Generates route files for all models for a FastAPI application.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      const config: PythonRouteConfig = {
        modelName: model.name,
        modelNameLower: model.name.toLowerCase(),
        model: model,
        hasAuthentication: Boolean(this.metaData?.authentication),
      };

      const code = this.generateFastApiRoutes(config);

      const fileName = `${toSnakeCase(model.name)}_routes.py`;
      const filePath = "src/routes";

      codeDataArr.push({ code, fileName, filePath });
    }

    return codeDataArr;
  }

  /**
   * Generates the necessary imports for a FastAPI route file.
   */
  private generateImports(config: PythonRouteConfig): string {
    const modelNameSnake = toSnakeCase(config.modelName);
    return `from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

# Import schemas, controllers, database session, and auth dependencies
from src.schemas.${modelNameSnake}_schema import ${config.modelName}Create, ${config.modelName}Read, ${config.modelName}Update
from src.controllers.${modelNameSnake}_controller import ${config.modelName}Controller
from src.lib.db import get_db
${config.hasAuthentication ? "from src.middlewares import get_current_user" : ""}
`;
  }

  /**
   * Generates a string of dependencies to be injected into the route function.
   */
  private generateDependenciesString(config: PythonRouteConfig): string {
    const deps = ["db: Session = Depends(get_db)"];
    if (config.hasAuthentication) {
      deps.push("current_user = Depends(get_current_user)");
    }
    return deps.join(", ");
  }

  /**
   * Generates the entire content for a single model's route file.
   */
  private generateFastApiRoutes(config: PythonRouteConfig): string {
    const { modelName, modelNameLower, model } = config;
    const imports = this.generateImports(config);
    const dependencies = this.generateDependenciesString(config);

    // Generate query parameters for filtering
    // Only simple types are suitable for query params (String, Boolean, Reference)
    const filterParams = model.properties
      .filter(p => ['String', 'Boolean', 'Reference'].includes(p.type))
      .map(p => {
        // Use original property name (no conversion)
        const paramName = p.name;
        const pyType = p.type === 'Boolean' ? 'bool' : (p.type === 'Reference' ? 'int' : 'str');
        return `${paramName}: Optional[${pyType}] = Query(None, description="Filter by ${paramName}")`;
      });

    const filterDictConstruction = model.properties
      .filter(p => ['String', 'Boolean', 'Reference'].includes(p.type))
      .map(p => {
        // Use original property name (no conversion)
        const paramName = p.name;
        return `"${paramName}": ${paramName}`;
      })
      .join(', ');

    return `${imports}
# Payload for bulk deletion
class IdsPayload(BaseModel):
    ids: List[int]

# Create an APIRouter for this model
router = APIRouter(
    prefix="/api/${modelNameLower}",
    tags=["${modelName}"]
)

# Initialize controller
${modelNameLower}_controller = ${modelName}Controller()

# === CREATE ===
@router.post("/", response_model=${modelName}Read, status_code=status.HTTP_201_CREATED)
def create_${modelNameLower}(*, ${dependencies}, ${modelNameLower}_in: ${modelName}Create):
    """
    Create a new ${modelNameLower}.
    The request body is validated against the ${modelName}Create schema.
    """
    return ${modelNameLower}_controller.create(db=db, obj_in=${modelNameLower}_in)

# === GET ALL ===
@router.get("/", response_model=List[${modelName}Read])
def get_all_${modelNameLower}s(
    *, 
    ${dependencies},
    skip: int = Query(0, ge=0, description="Number of items to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Max number of items to return"),
    ${filterParams.length > 0 ? filterParams.join(',\n    ') : ''}
):
    """
    Retrieve all ${modelNameLower}s with pagination and filtering.
    """
    filters = {${filterDictConstruction}}
    # Remove None values
    filters = {k: v for k, v in filters.items() if v is not None}
    
    return ${modelNameLower}_controller.get_all(db=db, skip=skip, limit=limit, filters=filters)

# === GET ONE BY ID ===
@router.get("/{id}", response_model=${modelName}Read)
def get_${modelNameLower}(*, ${dependencies}, id: int):
    """
    Retrieve a single ${modelNameLower} by its ID.
    """
    db_obj = ${modelNameLower}_controller.get(db=db, id=id)
    if not db_obj:
        raise HTTPException(status_code=404, detail="${modelName} not found")
    return db_obj

# === UPDATE (PUT) ===
@router.put("/{id}", response_model=${modelName}Read)
def update_${modelNameLower}(*, ${dependencies}, id: int, ${modelNameLower}_in: ${modelName}Update):
    """
    Update an existing ${modelName}.
    """
    db_obj = ${modelNameLower}_controller.get(db=db, id=id)
    if not db_obj:
        raise HTTPException(status_code=404, detail="${modelName} not found")
    return ${modelNameLower}_controller.update(db=db, db_obj=db_obj, obj_in=${modelNameLower}_in)

# === UPDATE (PATCH) ===
@router.patch("/{id}", response_model=${modelName}Read)
def patch_${modelNameLower}(*, ${dependencies}, id: int, ${modelNameLower}_in: ${modelName}Update):
    """
    Update an existing ${modelName}.
    """
    db_obj = ${modelNameLower}_controller.get(db=db, id=id)
    if not db_obj:
        raise HTTPException(status_code=404, detail="${modelName} not found")
    return ${modelNameLower}_controller.update(db=db, db_obj=db_obj, obj_in=${modelNameLower}_in)

# === DELETE ===
@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_${modelNameLower}(*, ${dependencies}, id: int):
    """
    Delete a ${modelName}.
    """
    db_obj = ${modelNameLower}_controller.get(db=db, id=id)
    if not db_obj:
        raise HTTPException(status_code=404, detail="${modelName} not found")
    ${modelNameLower}_controller.remove(db=db, id=id)
    return {"ok": True}

# === BULK CREATE ===
@router.post("/bulk", response_model=List[${modelName}Read], status_code=status.HTTP_201_CREATED)
def bulk_create_${modelNameLower}s(*, ${dependencies}, items: List[${modelName}Create]):
    """
    Bulk create ${modelNameLower}s from an array of ${modelName}Create objects.
    """
    if not isinstance(items, list) or len(items) == 0:
        raise HTTPException(status_code=400, detail="Request body must be a non-empty array")
    return ${modelNameLower}_controller.bulk_create(db=db, objs_in=items)

# === BULK DELETE ===
@router.delete("/bulk", status_code=status.HTTP_200_OK)
def bulk_delete_${modelNameLower}s(*, ${dependencies}, payload: IdsPayload):
    """
    Bulk delete ${modelNameLower}s by IDs.
    """
    if not isinstance(payload.ids, list) or len(payload.ids) == 0:
        raise HTTPException(status_code=400, detail="'ids' must be a non-empty array of integers")
    deleted = ${modelNameLower}_controller.bulk_delete(db=db, ids=payload.ids)
    return {"deleted": deleted}
`;
  }
}

export default PythonRouteFactory;
