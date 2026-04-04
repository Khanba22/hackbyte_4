/**
 * Options for auth templates
 */
interface AuthTemplateOptions {
    emailPasswordEnabled: boolean;
    googleAuthEnabled: boolean;
    additionalUserFields?: { fieldName: string; defaultValue: string }[];
}

export const authControllerTemplate = ({ emailPasswordEnabled, googleAuthEnabled }: AuthTemplateOptions) => `from typing import Annotated, Dict, Any
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session

# Local Imports
from src.services.auth_service import AuthService
from src.lib.db import get_db
from src.middlewares import get_current_user_id 
from src import schemas

# APIRouter acts as the Controller/Routes aggregator. 
# This file defines the endpoints and their logic.
router = APIRouter(prefix="/auth", tags=["Authentication"])

# Define the service dependency injection shorthand
AuthServiceDep = Annotated[AuthService, Depends(AuthService)]

@router.get(
    "/me", 
    response_model=schemas.UserRead,
    summary="Get current user profile",
)
async def get_current_user_endpoint(
    # Get the authenticated user's ID from the middleware/dependency
    current_user_id: Annotated[int, Depends(get_current_user_id)], 
    auth_service: AuthServiceDep,
    db: Session = Depends(get_db)
):
    """Retrieves authenticated user's details."""
    # Logic is delegated to the service
    return auth_service.get_user_by_id(user_id=current_user_id, db=db)

@router.post(
    "/refresh", 
    response_model=schemas.TokenRefreshResponse, 
    summary="Refresh access token",
)
async def refresh_token_endpoint(
    data: schemas.RefreshTokenInput, 
    auth_service: AuthServiceDep
):
    """Handles JWT refresh token request."""
    # Logic is delegated to the service
    return auth_service.refresh_access_token(refresh_token_data=data)

@router.post(
    "/logout", 
    status_code=status.HTTP_200_OK,
    summary="Logout user",
    response_model=Dict[str, str], # Ensures a consistent success response format
)
async def logout_user_endpoint(
    data: schemas.RefreshTokenInput, 
    auth_service: AuthServiceDep
):
    """Handles user logout."""
    auth_service.logout_user(refresh_token_data=data)
    return {"message": "Logout successful"}


${emailPasswordEnabled ? `
@router.post(
    "/register", 
    response_model=schemas.TokenPair, 
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
)
async def register_user_endpoint(
    data: schemas.RegisterInput, 
    auth_service: AuthServiceDep,
    db: Session = Depends(get_db)
):
    """Handles user registration."""
    return await auth_service.register_user(data=data, db=db)

@router.post(
    "/login", 
    response_model=schemas.TokenPair,
    summary="Login with email and password",
)
async def login_user_endpoint(
    data: schemas.LoginInput, 
    auth_service: AuthServiceDep,
    db: Session = Depends(get_db)
):
    """Handles user login."""
    return await auth_service.login_user(data=data, db=db)
` : ''}

${googleAuthEnabled ? `
@router.post(
    "/google", 
    response_model=schemas.TokenPair,
    summary="Authenticate with Google",
)
async def google_auth_endpoint(
    data: schemas.GoogleAuthInput, 
    auth_service: AuthServiceDep,
    db: Session = Depends(get_db)
):
    """Handles Google OAuth token exchange."""
    return await auth_service.authenticate_with_google(token=data.token, db=db)
` : ''}
`;