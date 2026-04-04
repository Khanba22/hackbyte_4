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
import {testModels} from "./test/TestModel"
import {testMetaData} from "./test/TestMetaData"
import AIGenerator from "./classes/AIGenerators/AiGenerator";
import TemplateGenerator from "./classes/AIGenerators/TemplateGenerator";
import {TEST_PROMPT} from "./test/TestPrompt"
import ValidatorFactory from "./classes/Factory/ValidatorFactory";
import TaskExtractor from "./classes/AIGenerators/TaskExtractor";
import { MessageContent } from "./interfaces/MessageContent";
import { Property } from "./interfaces/Property";
import fs from "fs";
import FunctionGenerator from "./classes/AIGenerators/FunctionGenerator";
import { TaskInterface } from "./interfaces/TaskInterface";
import { replaceText } from "./utils/textReplacer";

export const generateZipCode = async (models: Model[], metaData: MetaDataInterface) => {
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
  const fileGenerator: FileGenerator = new FileGenerator();
  const middleWareFactory = new MiddleWareFactory(models, metaData);
  const middleWareCode = middleWareFactory.generateCode();
  const validatorFactory = new ValidatorFactory(models, metaData);
  const validatorCode = validatorFactory.generateCode();
  fileGenerator.generateFiles(modelCode, "./output/src/prisma");
  fileGenerator.generateFiles(indexCode, "./output/");
  fileGenerator.generateFiles(controllerCode, "./output/src/controllers");
  fileGenerator.generateFiles(routeCode, "./output/src/routes");
  fileGenerator.generateFiles(serviceCode, "./output/src/services");
  fileGenerator.generateFiles(dbCode, "./output/src/lib");
  fileGenerator.generateFiles(middleWareCode, "./output/src/middlewares");
  fileGenerator.generateFiles(validatorCode, "./output/src/validators");
  const zipGenerator: ZipGenerator = new ZipGenerator();
  const folderedCodeData = {
    "src/prisma": modelCode,
    "/": indexCode,
    "src/controllers": controllerCode,
    "src/routes": routeCode,
    "src/services": serviceCode,
    "src/lib": dbCode,
    "src/middlewares": middleWareCode,
    "src/validators": validatorCode,
  };
  await zipGenerator.generateZipWithFolders(folderedCodeData);
  const zipFile = zipGenerator.getZip();
  return zipFile;
};




const generateTemplate = async (prompt: string) => {
  const templateGenerator: AIGenerator = new TemplateGenerator();
  const template = await templateGenerator.generateText(prompt);
  fs.writeFileSync("template.json",template);
  return template;
};

// generateTemplate("Generate a dummy schema of your choice that should contain not more that 6 models and should have inter connected relationships with each other including many to many use mongodb as a database")

import template from "./template.json"

generateZipCode(template.models, template.metaData as MetaDataInterface)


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
