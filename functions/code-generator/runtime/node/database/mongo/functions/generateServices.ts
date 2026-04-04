import { MetaDataInterface } from "@/interfaces/MetaDataInterface";

const generateAuthServices = (metaData: MetaDataInterface): string => {
    if (!metaData.authentication) return '';

    let res = `import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
`;

    // Add Google OAuth client if Google auth is enabled
    if (metaData.authenticationMethods.googleAuth) {
        res += `import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
`;
    }

    res += '\n';

    // Generate email/password authentication services
    if (metaData.authenticationMethods.emailPassword) {
        res += `export const signupService = async (
  email: string,
  password: string
) => {
  const hashedPassword = await bcrypt.hash(password, 10);

  const userExists = await prisma.user.findUnique({
    where: { email },
  });

  if (userExists) {
    throw new Error("User with this email already exists");
  }

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
    },
  });

  const token = jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET!
  );

  return { user, token };
};

export const loginService = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new Error("Invalid credentials");
  }

  const token = jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET!
  );

  return {
    token,
    user,
  };
};

`;
    }

    // Generate Google authentication service
    if (metaData.authenticationMethods.googleAuth) {
        res += `export const googleSignInService = async (idToken: string) => {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new Error("Invalid Google token payload");
  }

  let user = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: payload.email,
        googleId: payload.sub,
        password: "", // Empty password for OAuth users
      },
    });
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { email: payload.email },
      data: { googleId: payload.sub },
    });
  }

  const token = jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET!
  );

  return {
    token,
    user_id: user.id,
    email: user.email,
  };
};

`;
    }

    // Add token verification utility service
    res += `export const verifyTokenService = async (token: string) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    return user;
  } catch (error) {
    throw new Error("Invalid token");
  }
};
`;

    return res;
};

export const  generateServices = (metaData: MetaDataInterface): Record<string,string> => {
    const servicesCode: Record<string, string> = {};
    // Generate authentication services if authentication is enabled
    if (metaData?.authentication) {
        const authServices = generateAuthServices(metaData);
        servicesCode["authService.ts"] = authServices;
    }
    // Generate other services based on metaData
    // For example, if you have a service for handling user profiles

    
    // Add other service generation logic here if needed
    return servicesCode;
}
export default generateServices;