import { MongoDBModel } from "../interfaces/MongoDBModel"
import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import { sanitizeName } from "../../../utils/sanitizeName";

export const generateCrudRoutes = (MongoDBModel:MongoDBModel,metaData?:MetaDataInterface)=>{
  console.log(metaData)

  const sanitizedModelName = sanitizeName(MongoDBModel.name);

    const res = 
`import express from 'express';
const router = express.Router();
import {create${sanitizedModelName}, get${sanitizedModelName}, update${sanitizedModelName}, delete${sanitizedModelName}, getAll${sanitizedModelName}} from '../controllers/${sanitizedModelName}';

// Create
router.post('/', create${sanitizedModelName});
// Read
router.get('/:id', get${sanitizedModelName});
router.get('/', getAll${sanitizedModelName});
// Update
router.put('/:id', update${sanitizedModelName});
// Delete
router.delete('/:id', delete${sanitizedModelName});
export default router;
    `
    return res;
}