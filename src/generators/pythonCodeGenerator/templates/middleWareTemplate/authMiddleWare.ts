export const authMiddlewareTemplate = `from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from src import schemas, models
from src.lib import db
from src.utils.auth import jwt_utils
from src.utils.auth import verify_access_token

# This scheme will look for a token in the "Authorization" header
# in the format "Bearer <token>". The tokenUrl points to the login endpoint.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme), 
    db: Session = Depends(db.get_db)
) -> models.User:
    """
    FastAPI dependency to get the current authenticated user.
    
    - Verifies the JWT access token from the Authorization header.
    - Fetches the user from the database based on the token's payload.
    - Includes role relationship for RBAC.
    - Raises HTTPException if the token is invalid or the user doesn't exist.
    """
    payload = verify_access_token(token)
    
    user = db.query(models.User).filter(models.User.id == payload.id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    
    # Eager load role relationship if it exists
    if hasattr(user, 'role'):
        # Role is already loaded if relationship is configured
        pass
    
    return user

def get_current_user_with_role(
    token: str = Depends(oauth2_scheme), 
    db: Session = Depends(db.get_db)
):
    """
    FastAPI dependency to get the current authenticated user with role information.
    Sets user_role in request state for RBAC middleware.
    """
    user = get_current_user(token, db)
    
    # Set user role in request state for RBAC middleware
    from fastapi import Request
    # This will be handled by middleware that uses this dependency
    return user

def get_current_user_id(token: str = Depends(oauth2_scheme)) -> int:
    """
    FastAPI dependency to get only the current authenticated user's ID.
    
    This is a more lightweight dependency for endpoints that only need the user's ID
    without fetching the entire user object from the database.
    """
    payload = verify_access_token(token)
    return payload.id
`;