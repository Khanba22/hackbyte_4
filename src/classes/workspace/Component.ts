export class Component{
    public name:string;
    public children:Component[];
    public parent:Component | null;
    public constructor(name:string){
        this.name = name;
        this.children = [];
        this.parent = null;
    }
    public addChild(child:Component){
        child.parent = this;
        this.children.push(child);
    }
    public removeChild(child:Component){
        const index = this.children.indexOf(child);
        if(index != -1){
            this.children.splice(index,1);
            child.parent = null;
        }
    }
    public getChildren():Component[]{
        return this.children;
    }
    public getParent():Component | null{
        return this.parent;
    }
    
}