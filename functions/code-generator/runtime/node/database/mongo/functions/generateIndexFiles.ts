import { MongoDBModel } from "../interfaces/MongoDBModel";

const generateIndexFile = (MongoDBModels: MongoDBModel[]): string => {
  const res = `
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
${MongoDBModels.map((MongoDBModel) => {
  return `import ${MongoDBModel.name}Routes from './src/routes/${MongoDBModel.name}';`;
}).join("\n")}


const app = express();
app.use(express.json());
mongoose.connect(process.env.MONGO_DB_URI as string, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

app.use(cors({
  origin: '*', // You can specify your frontend URL here
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));


${MongoDBModels.map((MongoDBModel) => {
  return `app.use('/${MongoDBModel.name.toLowerCase()}' , ${MongoDBModel.name}Routes);`;
}).join("\n")}



app.listen(process.env.PORT || 4000, () => {
  console.log('Server is running on port 4000');
});
export default app;
`;

  return res;
};

const generateEnvFile = (): string => {
  const res = `
// Change this to your MongoDB connection string

MONGO_DB_URI=mongodb://localhost:27017/yourdb

//The port on which the server will run
// You can change this to any port you want
PORT=4000



`;

  return res;
};

const generatePackageJsonFile = (projectName: string): string => {
  const validProjectName = projectName
    .toLowerCase()
    .replace(" ", "-")
    .replace(/[^a-z0-9-]/g, "");
  const res = `

{
  "name": "${validProjectName}",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": {
    "start": "node dist/index.js",
    "build": "tsc",
    "dev": "ts-node index.ts"
  },
  "dependencies": {
    "body-parser": "^1.19.0",
    "cors": "^2.8.5",
    "dotenv": "^8.2.0",
    "express": "^4.17.1",
    "mongoose": "^5.10.9"
  },
  "devDependencies": {
    "@types/cors": "^2.8.18",
    "@types/express": "^4.17.8",
    "typescript": "^4.1.2"
  }
}

`;

  return res;
};

const generateTsConfigFile = (): string => {
  const res = `
{
  "compilerOptions": {
    "target": "ES6",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["index.ts", "src/**/*"],
  "exclude": ["dist", "node_modules"]
}


`;

  return res;
};

export const generateIndexFilesCode = (
  MongoDBModels: MongoDBModel[],
  projectName: string
): Record<string,string> => {
  const res: Record<string,string> = {};

  res["index.ts"] = generateIndexFile(MongoDBModels);
  res[".env"] = generateEnvFile();
  res["package.json"] = generatePackageJsonFile(projectName);
  res["tsconfig.json"] = generateTsConfigFile();


  return res;
};
