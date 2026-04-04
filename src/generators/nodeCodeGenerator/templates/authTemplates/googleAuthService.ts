export const googleAuthServiceTemplate = `import { OAuth2Client } from 'google-auth-library';
import logger from "@/src/utils/logger";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

interface GoogleUserInfo {
  email: string;
  email_verified: boolean;
  given_name?: string;
  family_name?: string;
  picture?: string;
  sub: string; // Google user ID
}

// Verify Google ID token
export const verifyGoogleToken = async (token: string): Promise<GoogleUserInfo | null> => {
  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      return null;
    }

    return {
      email: payload.email || '',
      email_verified: payload.email_verified || false,
      given_name: payload.given_name,
      family_name: payload.family_name,
      picture: payload.picture,
      sub: payload.sub,
    };
  } catch (error) {
    logger.error('Error verifying Google token:', error);
    return null;
  }
};

// Get Google OAuth URL (for server-side flow)
export const getGoogleAuthUrl = (): string => {
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:4000/auth/google/callback';
  
  const authUrl = client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
    redirect_uri: redirectUri,
  });

  return authUrl;
};

// Exchange authorization code for tokens
export const getGoogleTokens = async (code: string) => {
  try {
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:4000/auth/google/callback';
    
    const { tokens } = await client.getToken({
      code,
      redirect_uri: redirectUri,
    });

    return tokens;
  } catch (error) {
    logger.error('Error getting Google tokens:', error);
    throw new Error('Failed to exchange authorization code');
  }
};
`;