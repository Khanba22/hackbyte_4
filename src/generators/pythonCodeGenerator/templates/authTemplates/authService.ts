/**
 * Options for auth templates
 */
interface AuthTemplateOptions {
    emailPasswordEnabled: boolean;
    googleAuthEnabled: boolean;
    additionalUserFields?: { fieldName: string; defaultValue: string }[];
}

export const authServiceTemplate = ({
    emailPasswordEnabled,
    googleAuthEnabled,
    additionalUserFields = [],
}: AuthTemplateOptions) => {
    // Generate additional field assignments for User constructor
    // e.g., "role=data.role,"
    const additionalFieldAssignments = additionalUserFields
        .map((f) => `            ${f.fieldName}=data.${f.fieldName},`)
        .join("\n");

    // Generate additional field assignments with default values for OAuth
    // e.g., "role="USER","
    const additionalOAuthFieldAssignments = additionalUserFields
        .map((f) => `                ${f.fieldName}=${f.defaultValue},`)
        .join("\n");

    return `import time
from typing import Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

# IMPORTANT: These imports must reflect the final generated Python structure
from src import models, schemas
from src.models.user import User

# Imported utilities from utils/auth folder
from src.utils.auth import jwt_utils
${emailPasswordEnabled ? "from src.utils.auth import password_utils" : ""}
${googleAuthEnabled ? "from src.services import google_auth_service" : ""}

class AuthService:
    """Authentication and User Management Business Logic."""
    
    def _generate_token_response(self, user: User) -> Dict[str, Any]:
        """Generates token pair and user data response."""
        payload = schemas.TokenPayload(id=user.id, email=user.email) 
        access_token = jwt_utils.generate_access_token(payload)
        refresh_token = jwt_utils.generate_refresh_token(payload)
        
        return {
            "user": schemas.UserRead.from_orm(user), 
            "accessToken": access_token,
            "refreshToken": refresh_token,
        }

    ${emailPasswordEnabled
            ? `
    async def register_user(self, *, db: Session, data: schemas.RegisterInput) -> Dict[str, Any]:
        """Registers a new user with email and password."""
        # 1. Check if user already exists
        existing_user = db.query(User).filter((User.email == data.email) | (User.username == data.username)).first()

        if existing_user:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='User with this email or username already exists')

        # 2. Hash password
        hashed_password = await password_utils.hash_password(data.password)

        # 3. Create user with all required fields
        new_user = User(
            email=data.email,
            password=hashed_password,
            username=data.username,
${additionalFieldAssignments}
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        # 4. Generate tokens and response
        return self._generate_token_response(new_user)

    async def login_user(self, *, db: Session, data: schemas.LoginInput) -> Dict[str, Any]:
        """Logs in a user with email and password."""
        # 1. Find user by email
        user = db.query(User).filter(User.email == data.email).first()

        if not user or not user.password:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid credentials')

        # 2. Verify password
        is_password_valid = await password_utils.compare_password(data.password, user.password)

        if not is_password_valid:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid credentials')

        # 3. Generate tokens and response
        return self._generate_token_response(user)
    `
            : ""
        }

    ${googleAuthEnabled
            ? `
    async def authenticate_with_google(self, *, db: Session, token: str) -> Dict[str, Any]:
        """Authenticates a user using Google ID token (OAuth)."""
        # 1. Verify Google token (raises HTTPException on failure)
        google_user = await google_auth_service.verify_google_token(token)

        # 2. Find or create user
        user = db.query(User).filter(User.email == google_user["email"]).first()

        if not user:
            # Create a new user for Google OAuth with all required fields
            new_user = User(
                email=google_user["email"],
                # Set a non-hashable placeholder for OAuth users
                password="<OAUTH_USER>", 
                username=google_user["email"].split('@')[0],
                first_name=google_user.get("given_name"),
                last_name=google_user.get("family_name"),
                profile_picture_url=google_user.get("picture"),
                is_verified=google_user.get("email_verified", False),
${additionalOAuthFieldAssignments}
            )
            db.add(new_user)
            db.commit()
            db.refresh(new_user)
            user = new_user

        # 3. Generate tokens and response
        return self._generate_token_response(user)
    `
            : ""
        }

    def refresh_access_token(self, *, refresh_token_data: schemas.RefreshTokenInput) -> Dict[str, str]:
        """Generates a new access token using a valid refresh token."""
        # jwt_utils.verify_refresh_token raises HTTP 401 if invalid
        payload = jwt_utils.verify_refresh_token(refresh_token_data.refreshToken)
        
        # Generate new access token
        access_token = jwt_utils.generate_access_token(schemas.TokenPayload(id=payload.id, email=payload.email))

        return {"accessToken": access_token}

    def logout_user(self, *, refresh_token_data: schemas.RefreshTokenInput) -> None:
        """Logs out the user (Verify token validity and potentially blacklist/revoke)."""
        try:
            # Just verifying token validity is sufficient for basic logout
            jwt_utils.verify_refresh_token(refresh_token_data.refreshToken)
            # NOTE: For persistent logout, implement token blacklisting here using Redis/DB.
        except HTTPException as e:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid refresh token provided for logout') from e

    def get_user_by_id(self, *, db: Session, user_id: int) -> schemas.UserRead:
        """Retrieves a user profile without sensitive data."""
        user = db.query(User).filter(User.id == user_id).first()

        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='User not found')
        
        # Use Pydantic UserRead to enforce field selection
        return schemas.UserRead.from_orm(user)
`;
};