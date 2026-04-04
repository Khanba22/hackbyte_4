export const jwtUtilsTemplate = `import jwt, { SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "your-refresh-secret-key-change-in-production";
const JWT_EXPIRES_IN: SignOptions["expiresIn"] = Number(process.env.JWT_EXPIRES_IN) || "30Days";
const JWT_REFRESH_EXPIRES_IN: SignOptions["expiresIn"] = Number(process.env.JWT_REFRESH_EXPIRES_IN)|| "30Days";

import { RoleEnum } from "../../interfaces/RoleEnum";

interface TokenPayload {
  id: string;
  email: string;
  role?: RoleEnum;
  role_fk?: number;
}

interface DecodedToken extends TokenPayload {
  iat: number;
  exp: number;
}

// Generate access token (short-lived)
export const generateAccessToken = (payload: TokenPayload): string => {
  const webToken = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  return webToken;
};

// Generate refresh token (long-lived)
export const generateRefreshToken = (payload: TokenPayload): string => {
  const webToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });
  return webToken;
};

// Verify access token
export const verifyAccessToken = (token: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken;
    return { id: decoded.id, email: decoded.email, role: decoded.role, role_fk: decoded.role_fk };
  } catch (error) {
    throw new Error("Invalid or expired token");
  }
};

// Verify refresh token
export const verifyRefreshToken = (token: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as DecodedToken;
    return { id: decoded.id, email: decoded.email, role: decoded.role, role_fk: decoded.role_fk };
  } catch (error) {
    throw new Error("Invalid or expired refresh token");
  }
};

// Decode token without verification (for debugging)
export const decodeToken = (token: string): DecodedToken | null => {
  try {
    return jwt.decode(token) as DecodedToken;
  } catch {
    return null;
  }
};
`;