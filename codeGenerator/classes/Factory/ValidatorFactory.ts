import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { Model } from "../../interfaces/Model";
import { Property } from "../../interfaces/Property";

class ValidatorFactory extends CodeFactory {
    generateCode(): CodeDataInterface[] {
        const codeDataArr: CodeDataInterface[] = [];
        if (this.models) {
            for (const model of this.models) {
                codeDataArr.push({
                    fileName: `${model.name}Schema.ts`,
                    code: this.generateZodSchema(model)
                });
            }
        }
        return codeDataArr;
    }

    private generateZodSchema = (model: Model) => {
        const toZodType = (prop: Property): string => {
            let zodType = '';
            switch (prop.type) {
                case 'String':
                    zodType = 'z.string()';
                    if (prop.minLength) zodType += `.min(${prop.minLength})`;
                    if (prop.maxLength) zodType += `.max(${prop.maxLength})`;
                    if (prop.enum && prop.enum.length > 0) {
                        zodType = `z.enum([${prop.enum.map(e => `'${e}'`).join(', ')}])`;
                    }
                    if (prop.match) zodType += `.regex(new RegExp('${prop.match}'))`;
                    break;
                case 'Number':
                    zodType = 'z.number()';
                    if (prop.min !== undefined) zodType += `.min(${prop.min})`;
                    if (prop.max !== undefined) zodType += `.max(${prop.max})`;
                    break;
                case 'Boolean':
                    zodType = 'z.boolean()';
                    break;
                case 'Reference':
                case 'File':
                    zodType = 'z.string()';
                    if (prop.minLength) zodType += `.min(${prop.minLength})`;
                    if (prop.maxLength) zodType += `.max(${prop.maxLength})`;
                    break;
                case 'Date':
                    zodType = 'z.date()';
                    break;
                default:
                    zodType = 'z.any()';
            }
            if (prop.isArray) {
                zodType = `z.array(${zodType})`;
            }
            if (prop.required === false) {
                zodType += '.optional()';
            }
            return zodType;
        };

        const fields = model.properties.map(
            prop => `  ${prop.name}: ${toZodType(prop)}`
        ).join(',\n');

        return `import { z } from 'zod';

export const ${model.name}Schema = z.object({
${fields}
});
`;
    }
}

export default ValidatorFactory;