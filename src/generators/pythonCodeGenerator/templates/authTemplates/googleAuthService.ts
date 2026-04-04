/**
 * Options for auth templates
 */
interface AuthTemplateOptions {
    emailPasswordEnabled: boolean;
    googleAuthEnabled: boolean;
    additionalUserFields?: { fieldName: string; defaultValue: string }[];
}

export const googleAuthServiceTemplate = ({ }: AuthTemplateOptions) => `import os
from typing import Dict, Any, TypedDict
from fastapi import HTTPException, status
from google.oauth2 import id_token
from google.auth.transport import requests

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")
REQUEST = requests.Request()

class GoogleUserInfo(TypedDict):
    """Simplified structure for verified Google user data."""
    email: str
    email_verified: bool
    given_name: str
    family_name: str
    picture: str
    sub: str # Google user ID

async def verify_google_token(token: str) -> GoogleUserInfo:
    """Verifies a Google ID token and extracts user info."""
    try:
        payload = id_token.verify_oauth2_token(
            token, 
            REQUEST, 
            GOOGLE_CLIENT_ID
        )

        if payload.get('iss') not in ['accounts.google.com', 'https://accounts.google.com']:
            raise ValueError("Token issuer is invalid.")

        return {
            "email": payload.get('email', ''),
            "email_verified": payload.get('email_verified', False),
            "given_name": payload.get('given_name', ''),
            "family_name": payload.get('family_name', ''),
            "picture": payload.get('picture', ''),
            "sub": payload.get('sub', '')
        }
    except ValueError as e:
        print(f"Error verifying Google token: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, 
            detail="Invalid Google token"
        ) from e
    except Exception as e:
        print(f"Unexpected error during Google token verification: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google authentication failed due to server error"
        )
`;