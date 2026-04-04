import { MetaDataInterface } from "../../interfaces/MetaDataInterface";
import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { Model } from "../../interfaces/Model";

class RouteFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];
    for (const model of this.models) {
      const code = this.generateRoutes(model, this.metaData);
      const fileName = `${model.name}.routes.ts`;
      codeDataArr.push({ code, fileName });
    }
    return codeDataArr;
  }

  private addCustomRoutes = (code:string,baseCode:string) => {
    return baseCode.replace("**CUSTOM_ROUTE_CODE**", code);
  }

  private generateRoutes = (
    model: Model,
    metaData?: MetaDataInterface
  ): string => {
    const hasFileFields = model.properties.some((prop) => prop.type === "File");

    return `
import { Router } from 'express';
import {
  create${model.name},
  get${model.name},
  update${model.name},
  delete${model.name},
  getAll${model.name}s,
  bulkCreate${model.name}s,
  bulkDelete${model.name}s,
  patch${model.name},
  get${model.name}ByFilter,
} from '../controllers/${model.name}.controller';
import { ${model.name}Schema } from '../validators/${model.name}Schema';
import { validateRequest } from '../middlewares/validationMiddleware';



const router = Router();

// Basic CRUD routes
router.post('/',${
      hasFileFields ? `...fileUploadMiddleware(fileFields), ` : ""
    } validateRequest(${model.name}Schema), create${model.name});
router.get('/:id', get${model.name});
router.put('/:id', update${model.name});
router.delete('/:id', delete${model.name});
router.get('/', getAll${model.name}s);
router.patch('/:id', patch${model.name});
router.get('/filter', get${model.name}ByFilter);

// Bulk operations
router.post('/bulk', bulkCreate${model.name}s);
router.delete('/bulk', bulkDelete${model.name}s);

// Custom routes requested by the user
// **CUSTOM_ROUTE_CODE**

export default router;
`;
  };
}

export default RouteFactory;
