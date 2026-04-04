export const authRoutesTemplate = ({ 
  usernameConstraints 
}: { 
  emailPasswordEnabled: boolean; 
  googleAuthEnabled: boolean;
  usernameConstraints?: {
    minLength?: number;
    maxLength?: number;
    match?: string;
  };
}) => `import { Router, Request, Response } from 'express';
import * as authService from '@/src/services/AuthService.service';
import { authMiddleware, AuthenticatedRequest } from '@/src/middlewares/authMiddleware';
import { validateRequest } from '@/src/middlewares/validationMiddleware';
import { z } from 'zod';
import logger from "@/src/utils/logger";

const router = Router();


// Validation schemas
// Username constraints from User model
${usernameConstraints ? `
let usernameValidation = z.string();
${usernameConstraints.minLength ? `usernameValidation = usernameValidation.min(${usernameConstraints.minLength});` : ''}
${usernameConstraints.maxLength ? `usernameValidation = usernameValidation.max(${usernameConstraints.maxLength});` : ''}
${usernameConstraints.match ? `usernameValidation = usernameValidation.regex(new RegExp('${usernameConstraints.match}'));` : ''}
` : `
const usernameValidation = z.string();
`}

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    username: usernameValidation,
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string(),
});

// Register route
router.post('/register', validateRequest(registerSchema,"body"), async (req: Request, res: Response) => {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(400).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Registration failed' 
    });
  }
});

// Login route
router.post('/login', validateRequest(loginSchema,"body"), async (req: Request, res: Response) => {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(401).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Invalid credentials' 
    });
  }
});



// Google OAuth validation schema
const googleAuthSchema = z.object({
  body: z.object({
    token: z.string(),
  }),
});

// Google auth callback route
router.post('/google', validateRequest(googleAuthSchema), async (req: Request, res: Response) => {
  try {
    const result = await authService.authenticateWithGoogle(req.body.token);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    logger.error('Google auth error:', error);
    res.status(401).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Google authentication failed' 
    });
  }
});


// Refresh token validation schema
const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string(),
  }),
});

// Refresh token route
router.post('/refresh', validateRequest(refreshTokenSchema), async (req: Request, res: Response) => {
  try {
    const result = await authService.refreshAccessToken(req.body.refreshToken);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    logger.error('Refresh token error:', error);
    res.status(401).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Invalid refresh token' 
    });
  }
});

// Logout route
router.post('/logout', validateRequest(refreshTokenSchema), async (req: Request, res: Response) => {
  try {
    await authService.logoutUser(req.body.refreshToken);
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(401).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Logout failed' 
    });
  }
});

// Get current user route (protected)
router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    const user = await authService.getUserById(parseInt(authReq.user.id));
    const { password: _, ...userWithoutPassword } = user;
    res.status(200).json({ success: true, data: userWithoutPassword });
  } catch (error) {
    logger.error('Get current user error:', error);
    res.status(404).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'User not found' 
    });
  }
});

export default router;
`;