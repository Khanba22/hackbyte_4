import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { toSnakeCase } from "@/generators/pythonCodeGenerator/utils/normalise";

/**
 * Generates the Python code for a controller file, containing
 * all the CRUD (Create, Read, Update, Delete) business logic.
 */
export function pythonControllerTemplate({ model }: { model: ModelInterface }): string {
    const modelName = model.name;
    const modelNameSnake = toSnakeCase(modelName);

    // Whitelist allowed filter fields (excluding sensitive or complex fields for now)
    const allowedFilters = model.properties
        .filter(p => p.type !== 'File') // Examples of exclusion
        .map(p => {
            // Use original property name (no conversion)
            const field = p.name;
            return `"${field}"`;
        })
        .join(', ');

    return `from sqlalchemy.orm import Session
from typing import Any, Dict, Union, List, Optional
from fastapi import HTTPException
from sqlalchemy import select

from .. import models, schemas
from ..utils.api_error_handler import handle_api_error, handle_sync_api_error

class ${modelName}Controller:
    \"\"\"Business logic for ${modelNameSnake} CRUD operations.\"\"\"

    # --- GET (by ID) ---
    @handle_sync_api_error
    def get(self, db: Session, id: int) -> Optional[models.${modelName}]:
        \"\"\"Retrieve a single ${modelNameSnake} by its ID.\"\"\"
        return db.query(models.${modelName}).filter(models.${modelName}.id == id).first()

    # --- GET ALL ---
    @handle_sync_api_error
    def get_all(
        self, 
        db: Session, 
        skip: int = 0, 
        limit: int = 100,
        filters: Optional[Dict[str, Any]] = None
    ) -> List[models.${modelName}]:
        \"\"\"
        Retrieve all ${modelNameSnake} records with pagination and filtering.
        \"\"\"
        query = db.query(models.${modelName})
        
        # Apply strict filtering
        ALLOWED_FILTERS = {${allowedFilters}}
        if filters:
            for key, value in filters.items():
                if key in ALLOWED_FILTERS and value is not None:
                     # Basic equality filter, can be expanded to range/like support
                     if hasattr(models.${modelName}, key):
                        query = query.filter(getattr(models.${modelName}, key) == value)
        
        return query.offset(skip).limit(limit).all()

    # --- CREATE ---
    @handle_sync_api_error
    def create(self, db: Session, *, obj_in: schemas.${modelName}Create) -> models.${modelName}:
        \"\"\"Create a new ${modelNameSnake}.\"\"\"
        # Convert Pydantic model to dict (excluding unset if needed, but for create we want defaults)
        obj_data = obj_in.model_dump() if hasattr(obj_in, 'model_dump') else obj_in.dict()
        
        db_obj = models.${modelName}(**obj_data)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    # --- BULK CREATE ---
    @handle_sync_api_error
    def bulk_create(self, db: Session, *, objs_in: List[schemas.${modelName}Create]) -> List[models.${modelName}]:
        \"\"\"Bulk create ${modelNameSnake} records in a single transaction.\"\"\"
        # Convert all to dicts
        db_objs = [
            models.${modelName}(**(obj.model_dump() if hasattr(obj, 'model_dump') else obj.dict())) 
            for obj in objs_in
        ]
        
        db.add_all(db_objs)
        db.commit()
        
        # Optimization: Do NOT refresh every single object (N+1 SELECTs).
        # SQLAlchemy session already contains them. 
        # If IDs are needed, they are populated after commit for Postgres/MySQL (mostly).
        return db_objs

    # --- UPDATE ---
    @handle_sync_api_error
    def update(
        self,
        db: Session,
        *,
        db_obj: models.${modelName},
        obj_in: Union[schemas.${modelName}Update, Dict[str, Any]]
    ) -> models.${modelName}:
        \"\"\"Update an existing ${modelNameSnake}.\"\"\"
        if isinstance(obj_in, dict):
            update_data = obj_in
        else:
            # exclude_unset=True ensures we only update fields that were provided
            update_data = obj_in.model_dump(exclude_unset=True) if hasattr(obj_in, 'model_dump') else obj_in.dict(exclude_unset=True)

        for field in update_data:
            if hasattr(db_obj, field):
                setattr(db_obj, field, update_data[field])

        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    # --- DELETE ---
    @handle_sync_api_error
    def remove(self, db: Session, *, id: int) -> Optional[models.${modelName}]:
        \"\"\"Delete a ${modelNameSnake} by its ID.\"\"\"
        obj = db.query(models.${modelName}).get(id)
        if obj:
            db.delete(obj)
            db.commit()
        return obj

    # --- BULK DELETE ---
    @handle_sync_api_error
    def bulk_delete(self, db: Session, *, ids: List[int]) -> int:
        \"\"\"Bulk delete ${modelNameSnake} records by a list of IDs. Returns deleted count.\"\"\"
        q = db.query(models.${modelName}).filter(models.${modelName}.id.in_(ids))
        deleted = q.delete(synchronize_session=False)
        db.commit()
        return deleted
`;
}
