/**
 * Options for auth templates
 */
interface AuthTemplateOptions {
    emailPasswordEnabled: boolean;
    googleAuthEnabled: boolean;
    additionalUserFields?: { fieldName: string; defaultValue: string }[];
}

export const jwtUtilsTemplate = ({ }: AuthTemplateOptions) => `import os
from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from fastapi import status, HTTPException

# Local schema import
from src import schemas

# JWT Configuration (Reads from environment variables)
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ.get("JWT_EXPIRES_IN_MINUTES", 15))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.environ.get("JWT_REFRESH_EXPIRES_DAYS", 7))

JWT_SECRET = os.environ.get("JWT_SECRET", "your-secret-key-change-in-production")
JWT_REFRESH_SECRET = os.environ.get("JWT_REFRESH_SECRET", "your-refresh-secret-key-change-in-production")
ALGORITHM = "HS256"

def create_token(data: dict, secret: str, expires_delta: timedelta) -> str:
    """Helper function to create a JWT."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire})
    
    encoded_jwt = jwt.encode(to_encode, secret, algorithm=ALGORITHM)
    return encoded_jwt

def generate_access_token(payload: schemas.TokenPayload) -> str:
    """Generate access token (short-lived)."""
    return create_token(
        payload.dict(), 
        JWT_SECRET, 
        timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )

def generate_refresh_token(payload: schemas.TokenPayload) -> str:
    """Generate refresh token (long-lived)."""
    return create_token(
        payload.dict(), 
        JWT_REFRESH_SECRET, 
        timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )

def verify_token(token: str, secret: str) -> schemas.TokenPayload:
    """Verify and decode a JWT, raising HTTPException on failure."""
    try:
        payload = jwt.decode(token, secret, algorithms=[ALGORITHM])
        if "id" not in payload or "email" not in payload:
            raise JWTError("Invalid payload structure")
        return schemas.TokenPayload(id=int(payload["id"]), email=payload["email"])
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, 
            detail="Invalid or expired token"
        ) from e

def verify_access_token(token: str) -> schemas.TokenPayload:
    """Verify access token."""
    return verify_token(token, JWT_SECRET)

def verify_refresh_token(token: str) -> schemas.TokenPayload:
    """Verify refresh token."""
    return verify_token(token, JWT_REFRESH_SECRET)
`;