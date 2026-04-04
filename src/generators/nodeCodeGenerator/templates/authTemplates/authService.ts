export const authServiceTemplate = ({ emailPasswordEnabled, googleAuthEnabled }: { emailPasswordEnabled: boolean; googleAuthEnabled: boolean }) => `import db from '../lib/db';
import * as jwtUtils from '@/src/utils/auth/jwtUtils';
${emailPasswordEnabled ? "import * as passwordUtils from '@/src/utils/auth/passwordUtils';" : ''}
${googleAuthEnabled ? "import * as googleAuthService from '@/src/services/GoogleAuthService.service';" : ''}

interface RegisterData {
  email: string;
  password: string;
  username: string;
}

interface LoginData {
  email: string;
  password: string;
}

${emailPasswordEnabled ? `
// Register a new user
export const registerUser = async ({ email, password, username }: RegisterData) => {
  // Check if user already exists
  const existingUser = await db.user.findFirst({
    where: {
      OR: [{ email }, { username }],
    },
  });

  if (existingUser) {
    throw new Error('User with this email or username already exists');
  }

  // Hash password
  const hashedPassword = await passwordUtils.hashPassword(password);

  // Assign a default role
  const defaultRole = await db.role.findFirst() || await db.role.create({
    data: { type: 'admin', description: 'Default admin role' }
  });

  // Create user
  const user = await db.user.create({
    data: {
      email,
      password: hashedPassword,
      username,
      role: { connect: { id: defaultRole.id } }
    },
    include: {
      role: true
    }
  });

  // Generate tokens
  const tokenPayload = {
    id: user.id.toString(),
    email: user.email,
    role: user.role?.type as any,
    role_fk: user.role_fk ?? undefined
  };
  const accessToken = jwtUtils.generateAccessToken(tokenPayload);
  const refreshToken = jwtUtils.generateRefreshToken(tokenPayload);

  // Remove password from response
  const { password: _, ...userWithoutPassword } = user;

  return {
    user: userWithoutPassword,
    accessToken,
    refreshToken,
  };
};

// Login user
export const loginUser = async ({ email, password }: LoginData) => {
  // Find user
  const user = await db.user.findUnique({
    where: { email },
    include: { role: true }
  });

  if (!user) {
    throw new Error('Invalid credentials');
  }

  // Verify password
  const isPasswordValid = await passwordUtils.comparePassword(password, user.password);

  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  // Generate tokens
  const tokenPayload = {
    id: user.id.toString(),
    email: user.email,
    role: user.role?.type as any,
    role_fk: user.role_fk ?? undefined
  };
  const accessToken = jwtUtils.generateAccessToken(tokenPayload);
  const refreshToken = jwtUtils.generateRefreshToken(tokenPayload);

  // Remove password from response
  const { password: _, ...userWithoutPassword } = user;

  return {
    user: userWithoutPassword,
    accessToken,
    refreshToken,
  };
};
` : ''}

${googleAuthEnabled ? `
// Authenticate with Google
export const authenticateWithGoogle = async (token: string) => {
  // Verify Google token
  const googleUser = await googleAuthService.verifyGoogleToken(token);

  if (!googleUser) {
    throw new Error('Invalid Google token');
  }

  // Find or create user
  let user = await db.user.findUnique({
    where: { email: googleUser.email },
    include: { role: true }
  });

  if (!user) {
    // Assign a default role
    const defaultRole = await db.role.findFirst() || await db.role.create({
      data: { type: 'admin', description: 'Default admin role' }
    });

    user = await db.user.create({
      data: {
        email: googleUser.email,
        username: googleUser.email.split('@')[0],
        password: '', // No password for OAuth users
        firstName: googleUser.given_name,
        lastName: googleUser.family_name,
        profilePictureUrl: googleUser.picture,
        isVerified: googleUser.email_verified,
        role: { connect: { id: defaultRole.id } }
      } as any,
      include: { role: true }
    });
  }

  // Generate tokens
  const tokenPayload = {
    id: user.id.toString(),
    email: user.email,
    role: user.role?.type as any,
    role_fk: user.role_fk ?? undefined
  };
  const accessToken = jwtUtils.generateAccessToken(tokenPayload);
  const refreshToken = jwtUtils.generateRefreshToken(tokenPayload);

  const { password: _, ...userWithoutPassword } = user;

  return {
    user: userWithoutPassword,
    accessToken,
    refreshToken,
  };
};
` : ''}

// Refresh access token
export const refreshAccessToken = async (refreshToken: string) => {
  try {
    const payload = jwtUtils.verifyRefreshToken(refreshToken);
    
    // Generate new access token
    const tokenPayload = {
      id: payload.id,
      email: payload.email,
      role: payload.role as any,
      role_fk: payload.role_fk
    };
    const accessToken = jwtUtils.generateAccessToken(tokenPayload);

    return { accessToken };
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

// Logout user (optional: implement token blacklisting)
export const logoutUser = async (refreshToken: string) => {
  // Implement token blacklisting if needed
  // For now, just verify the token is valid
  try {
    jwtUtils.verifyRefreshToken(refreshToken);
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

// Get user by ID
export const getUserById = async (id: number) => {
  const user = await db.user.findUnique({
    where: { id }
  });

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};
`;