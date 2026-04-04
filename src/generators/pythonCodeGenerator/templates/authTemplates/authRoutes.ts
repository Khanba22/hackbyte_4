/**
 * Options for auth templates
 */
interface AuthTemplateOptions {
    emailPasswordEnabled: boolean;
    googleAuthEnabled: boolean;
    additionalUserFields?: { fieldName: string; defaultValue: string }[];
}

export const authRoutesTemplate = ({ emailPasswordEnabled, googleAuthEnabled }: AuthTemplateOptions) => `from fastapi import APIRouter
from src.controllers.auth_controller import router as auth_controller_router

# This file is the official entry point for registering Auth routes in src/main.py.

# Main router to be included in the main application (src/main.py)
router = APIRouter()

router.include_router(auth_controller_router)
`;
