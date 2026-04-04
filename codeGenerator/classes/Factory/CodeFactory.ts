import { Model } from "../../interfaces/Model";
import { MetaDataInterface } from "../../interfaces/MetaDataInterface";
import { CodeDataInterface } from "../../interfaces/CodeDataInterface";

interface CodeFactoryInterface{
    generateCode(): CodeDataInterface[];
}

class CodeFactory implements CodeFactoryInterface{

    models: Model[] = [];
    metaData: MetaDataInterface = {} as MetaDataInterface;

    constructor(models: Model[], metaData: MetaDataInterface){
        this.models = models;
        this.metaData = metaData;
    }

    generateCode(): CodeDataInterface[]{
        return [];
    }
}

export default CodeFactory;