import ModelCodeFactory from "./classes/Factory/ModelCodeFactory";
import IndexCodeFactory from "./classes/Factory/IndexCodeFactory";
import ControllerFactory from "./classes/Factory/ControllerFactory";
import RouteFactory from "./classes/Factory/RouteFactory";
import ServiceCodeFactory from "./classes/Factory/ServiceCodeFactory";
import FileGenerator from "./classes/FileGenerators/FileGenerator";
import { MetaDataInterface } from "./interfaces/MetaDataInterface";
import { Model } from "./interfaces/Model";
import MiddleWareFactory from "./classes/Factory/MiddleWareFactory";
import DbCodeFactory from "./classes/Factory/DbCodeFactory";
import ZipGenerator from "./classes/FileGenerators/ZipGenerator";
import { testModels } from "./test/TestModel";
import { testMetaData } from "./test/TestMetaData";
import AIGenerator from "./classes/AIGenerators/AiGenerator";
import TemplateGenerator from "./classes/AIGenerators/TemplateGenerator";
import { TEST_PROMPT } from "./test/TestPrompt";
import ValidatorFactory from "./classes/Factory/ValidatorFactory";
// import TaskExtractor from "./classes/AIGenerators/TaskExtractor";
// import { MessageContent } from "./interfaces/MessageContent";
// import { Property } from "./interfaces/Property";
// import FunctionGenerator from "./classes/AIGenerators/FunctionGenerator";
// import { TaskInterface } from "./interfaces/TaskInterface";
// import { replaceText } from "./utils/textReplacer";
// import { findRelations } from "./utils/findRelations";
import { metaData, models } from "./response.json";
import fs from "fs";
import { CodeDataInterface } from "./interfaces/CodeDataInterface";

const fileStructure = {
  src: {
    prisma: ["schema.prisma"],
    controllers: [],
    routes: [],
    services: [],
    validators: [],
    lib: ["db.ts"],
    middlewares: [],
  },
  "/": ["index.ts", "package.json", "tsconfig.json", "README.md"],
};

export const generateZipCode = async (
  models: Model[],
  metaData: MetaDataInterface
) => {
  const modelCodeFactory = new ModelCodeFactory(models, metaData);
  const modelCode = modelCodeFactory.generateCode();
  const indexCodeFactory = new IndexCodeFactory(models, metaData);
  const indexCode = indexCodeFactory.generateCode();
  const controllerCodeFactory = new ControllerFactory(models, metaData);
  const controllerCode = controllerCodeFactory.generateCode();
  const routeCodeFactory = new RouteFactory(models, metaData);
  const routeCode = routeCodeFactory.generateCode();
  const serviceCodeFactory = new ServiceCodeFactory(models, metaData);
  const serviceCode = serviceCodeFactory.generateCode();
  const dbCodeFactory = new DbCodeFactory(models, metaData);
  const dbCode = dbCodeFactory.generateCode();
  const middleWareFactory = new MiddleWareFactory(models, metaData);
  const middleWareCode = middleWareFactory.generateCode();
  const validatorFactory = new ValidatorFactory(models, metaData);
  const validatorCode = validatorFactory.generateCode();

  const zipGenerator: ZipGenerator = new ZipGenerator();
  const folderedCodeData = {
    "src/prisma": modelCode,
    "/": indexCode,
  };
  const modifiedfileStructure = {
    ...fileStructure,
    "src/controllers": [controllerCode.map((code) => code.fileName)],
    "src/routes": [routeCode.map((code) => code.fileName)],
    "src/services": [serviceCode.map((code) => code.fileName)],
    "src/lib": [dbCode.map((code) => code.fileName)],
    "src/middlewares": [middleWareCode.map((code) => code.fileName)],
    "src/validators": [validatorCode.map((code) => code.fileName)],
  };
  const managedCodeData: {
    data: CodeDataInterface[];
    filePath: string;
  }[] = [
    {
      data: modelCode,
      filePath: "./output/src/prisma",
    },
    {
      data: indexCode,
      filePath: "./output/",
    },
    {
      data: controllerCode,
      filePath: "./output/src/controllers",
    },
    {
      data: routeCode,
      filePath: "./output/src/routes",
    },
    {
      data: serviceCode,
      filePath: "./output/src/services",
    },
    {
      data: dbCode,
      filePath: "./output/src/lib",
    },
    {
      data: middleWareCode,
      filePath: "./output/src/middlewares",
    },
    {
      data: validatorCode,
      filePath: "./output/src/validators",
    },
  ];
  writeToFiles(managedCodeData);

  await zipGenerator.generateZipWithFolders(folderedCodeData);
  const zipFile = zipGenerator.getZip();
  return zipFile;
};

const writeToFiles = (
  codeData: {
    data: CodeDataInterface[];
    filePath: string;
  }[]
) => {
  const fileGenerator: FileGenerator = new FileGenerator();
  codeData.forEach(({ data, filePath }) => {
    fileGenerator.generateFiles(data, filePath);
  });
};

// const generateTemplate = async (prompt: string) => {
//   const templateGenerator: AIGenerator = new TemplateGenerator();
//   const template = await templateGenerator.generateText(prompt);
//   fs.writeFileSync("template.json",template);
//   return template;
// };

// generateTemplate(TEST_PROMPT)

// import template from "./template.json"
generateZipCode(models, metaData as MetaDataInterface);

// const extractTasks = async()=>{
//   const taskExtractor:TaskExtractor = new TaskExtractor();
//   const modifiedTestModels = testModels.map((model:Model)=>{
//     return {
//       name:model.name,
//       properties:model.properties.map((field:Property)=>{
//         if(field.reference){
//           return {
//             name:field.name,
//             type:field.type,
//             reference:field.reference,
//           }
//         }else{
//           return {
//             name:field.name,
//             type:field.type,
//           }
//         }
//       })
//     }
//   })

//   const additionalMessages:MessageContent[] = [
//     {
//       role:"user",
//       parts:[{text:`This is the Schema Model along with the relationships for the Code: \n ${JSON.stringify(modifiedTestModels)}`}]
//     },
//     {
//       role:"model",
//       parts:[{text:"I understand the system instructions. Now Provide me with the SRC document of the system and I will extract all the business logic and tasks that are required to be done."}]
//     }
//   ]

//   const tasks = await taskExtractor.generateText(TEST_PROMPT,additionalMessages);
//   fs.writeFileSync("tasks.json",tasks);
//   console.log(tasks);
// }

// generateTemplate(TEST_PROMPT);

// extractTasks();

// const generateFunctionsFromTasks = async()=>{
//   const functionGenerator:FunctionGenerator = new FunctionGenerator();
//   const tasks = JSON.parse(fs.readFileSync("tasks.json","utf-8"));
//   // const functions = await Promise.all(tasks.map(async(task:TaskInterface)=>{
//   //   const additionalMessages:MessageContent[] = [
//   //     {
//   //       role:"user",
//   //       parts:[{text:`This is the task that is required to be done: \n ${JSON.stringify(task)}`}]
//   //     }
//   //   ]
//   //   const functionCode = await functionGenerator.generateFunction(task,additionalMessages);
//   //   return functionCode;
//   // }));
//   const functions = await functionGenerator.generateFunction(tasks[0],[]);
//   fs.writeFileSync("functions.json",functions);
// }

// generateFunctionsFromTasks();

//
