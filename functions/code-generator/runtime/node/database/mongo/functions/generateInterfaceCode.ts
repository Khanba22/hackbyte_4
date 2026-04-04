import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import { MongoDBModel } from "../interfaces/MongoDBModel";
import { sanitizeName } from "../../../utils/sanitizeName";

const indent = (level: number) => "    ".repeat(level);

const defaultDataTypes:string[] = ["Number","String","Boolean"]

export const generateInterfaceCode = (MongoDBModel: MongoDBModel,metaData?:MetaDataInterface): string => {
  console.log(metaData)
  
  const sanitizedModelName = sanitizeName(MongoDBModel.name);

  return `import mongoose from "mongoose";
export interface ${sanitizedModelName}I {
${MongoDBModel.properties
  .map(
    (prop) =>
    {
      let result = "";
      result += `${indent(1)}${prop.name}: `;
      if(prop.type === "ObjectId") {
        result += `mongoose.Schema.Types.ObjectId`;
      }else if(!defaultDataTypes.includes(prop.type)){
          result += `${prop.type}`
      } 
      else {
        result += `${prop.type.toLowerCase()}`;
      }
      result += `${prop.isArray ? "[]" : ""};`;
      return result;
    }
  )
  .join("\n")}
}
`;
};