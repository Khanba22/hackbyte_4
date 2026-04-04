import { Model } from "./Model";
import { MetaDataInterface } from "./MetaDataInterface";

export interface CodeFactoryInterface{
    models:Model[],
    metaData:MetaDataInterface,
    generateCode:()=>string[];
}