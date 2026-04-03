import { Component } from "./Component";
import { InterfaceComponent } from "./InterfaceComponent";

export class ContextComponent extends Component{
    interface:InterfaceComponent | null;
    constructor(name:string){
        super(name);
        this.interface = null;
    }
    setInterface(interfaceComponent:InterfaceComponent){
        this.interface = interfaceComponent;
    }
    getInterface():InterfaceComponent | null{
        return this.interface;
    }
    removeInterface():void{
        this.interface = null;
    }
    getProperties():Map<string,string>{
        if(this.interface){
            return this.interface.getProperties();
        }
        return new Map();
    }
}