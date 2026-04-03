import { Component } from "./Component";

export class InterfaceComponent extends Component {
    properties = new Map<string,string>();
    constructor(name:string){
        super(name);
    }
    addProperty(key:string,value:string):void{
        this.properties.set(key,value);
    }
    removeProperty(key:string):void{
        this.properties.delete(key);
    }
    getProperty(key:string):string | undefined{
        return this.properties.get(key);
    }
    getProperties():Map<string,string>{
        return this.properties;
    }
    setProperties(properties:Map<string,string>):void{
        this.properties = properties;
    }
    setProperty(key:string,value:string):void{
        this.properties.set(key,value);
    }
    getPropertyKeys():string[]{
        return Array.from(this.properties.keys());
    }
    getPropertyValues():string[]{
        return Array.from(this.properties.values());
    }
    getPropertyEntries():[string,string][]{
        return Array.from(this.properties.entries());
    }
}