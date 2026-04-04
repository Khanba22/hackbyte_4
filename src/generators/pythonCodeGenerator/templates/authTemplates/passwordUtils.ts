/**
 * Options for auth templates
 */
interface AuthTemplateOptions {
    emailPasswordEnabled: boolean;
    googleAuthEnabled: boolean;
    additionalUserFields?: { fieldName: string; defaultValue: string }[];
}

export const passwordUtilsTemplate = ({ }: AuthTemplateOptions) => `import bcrypt
import os

# Salt rounds for bcrypt (can be configured in .env)
SALT_ROUNDS = int(os.environ.get("BCRYPT_SALT_ROUNDS", 10))

async def hash_password(password: str) -> str:
    """Hashes a plaintext password using bcrypt."""
    try:
        # bcrypt.hashpw requires bytes
        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(SALT_ROUNDS))
        return hashed.decode('utf-8')
    except Exception as e:
        print(f"Error hashing password: {e}")
        raise ValueError("Error hashing password")

async def compare_password(password: str, hashed_password: str) -> bool:
    """Compares a plaintext password to a hash."""
    try:
        # bcrypt.checkpw requires bytes
        is_match = bcrypt.checkpw(password.encode('utf-8'), hashed_password.encode('utf-8'))
        return is_match
    except Exception as e:
        print(f"Error comparing passwords: {e}")
        # Return False instead of raising an exception on comparison failure
        return False
`;
