import { Model } from "../interfaces/Model"
import Relation from "../interfaces/Relation";

export const findRelations = (models:Model[])=>{
    const relations:Relation[] = []

    models.forEach(model => {
       const properties = model.properties;
       properties.forEach(property=>{
        if(property.type === "Reference" && property.reference){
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