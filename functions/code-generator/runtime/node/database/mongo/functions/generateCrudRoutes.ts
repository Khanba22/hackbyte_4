import { MongoDBModel } from "../interfaces/MongoDBModel"




export const generateCrudRoutes = (MongoDBModel:MongoDBModel)=>{
    const res = 
`import express from 'express';
const router = express.Router();
import {create${MongoDBModel.name}, get${MongoDBModel.name}, update${MongoDBModel.name}, delete${MongoDBModel.name}, getAll${MongoDBModel.name}} from '../controllers/${MongoDBModel.name}';

// Create
router.post('/', create${MongoDBModel.name});
// Read
router.get('/:id', get${MongoDBModel.name});
router.get('/', getAll${MongoDBModel.name});
// Update
router.put('/:id', update${MongoDBModel.name});
// Delete
router.delete('/:id', delete${MongoDBModel.name});
export default router;
    `
    return res;
}