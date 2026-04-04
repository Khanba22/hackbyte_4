import { MetaDataInterface } from "@/interfaces/MetaDataInterface"
// import { MongoDBModel } from "../interfaces/MongoDBModel"

// export const generateMiddleware = (models:MongoDBModel,metaData:MetaDataInterface)=>{
    
// }


const generateAuthMiddleware = (): string => {
    return `
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = req.header("Authorization")?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Access denied, no token provided" });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    (req as any).user = decoded;
    next();
  } catch (e) {
    res.status(400).json({ error: "Invalid token" });
  }
};
`
}



export const generateMiddleware = (metaData: MetaDataInterface): Record<string, string> => {
    const res: Record<string, string> = {};
    
    // Generate authentication middleware
    if (metaData.authentication) {
        res["authMiddleware.ts"] = generateAuthMiddleware();
    }
    // Add more middleware generation functions as needed
    return res;
};