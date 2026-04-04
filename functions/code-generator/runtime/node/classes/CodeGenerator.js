"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeGenerator = void 0;
var CodeGenerator = /** @class */ (function () {
    function CodeGenerator(generateIndexFilesCode, generateInterfaceCode, generateModelCode, generateControllerCode, generateRouteCode) {
        this.generateIndexFilesCode = generateIndexFilesCode;
        this.generateInterfaceCode = generateInterfaceCode;
        this.generateModelCode = generateModelCode;
        this.generateControllerCode = generateControllerCode;
        this.generateRouteCode = generateRouteCode;
    }
    CodeGenerator.prototype.generateSourceCode = function (models) {
        // This method should be implemented in subclasses
        console.log(models);
        throw new Error("Method not implemented.");
    };
    return CodeGenerator;
}());
exports.CodeGenerator = CodeGenerator;
