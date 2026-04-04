interface ModificationInterface{
    path: "/" | "/src/routes" | "/src/controllers" | "/src/middlewares" | "/src/services" | "src/validators";
    file:string;
    imports:string[];
    code:string[];
}

