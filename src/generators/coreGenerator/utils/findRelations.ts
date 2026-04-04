import { ModelInterface, ModelPropertyType } from "@/interfaces"
import Relation from "@/interfaces/codeGeneratorInterfaces/Relation";

export const findRelations = (models:ModelInterface[])=>{
    const relations:Relation[] = []

    models.forEach(model => {
       const properties = model.properties;
       properties.forEach(property=>{
        if(property.type === ModelPropertyType.Reference && property.reference){
            const relationType = property.isArray ? "OneToMany" : "OneToOne";
            const referenceModel = models.find(m=>m.name === property.reference);
            if(referenceModel){
                relations.push({
                    key: property.name,
                    from: model.name,
                    to: referenceModel.name,
                    type: relationType
                });
            }
        }
       })
    })

    return relations.sort((a,b)=>a.to > b.to ? 1 : -1)
}