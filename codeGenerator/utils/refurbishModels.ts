import { Model } from "../interfaces/Model";
import Relation , {relationTypes} from "../interfaces/Relation";
// export const refurbishModels = (models: Model[],relations:Relation[]) => {
//     const updatedModels = models.map(model => {
//         const updatedProperties = model.properties.map(property => {
//         if (property.type === "Reference" && property.reference) {
//             const relation = relations.find(
//             rel => rel.from === model.name && rel.key === property.name
//             );
//             if (relation) {
//             return {
//                 ...property,
//                 relationType: relation.type,
//                 reference: relation.to
//             };
//             }
//         }
//         return property;
//         });
//         return { ...model, properties: updatedProperties };
//     });
    
//     return updatedModels;
// }