import JSZip from "jszip";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import PathStandardizer from "../../utils/PathStandardizer";
import fs from "fs";
import {CODE_GEN_CONFIG} from "@/constants/codeGenConfig"
class ZipGenerator{
    private zip: JSZip;
    private content: Buffer | null;
    constructor(){
        this.zip = new JSZip();
        this.content = null;
    }

    async generateZip(codeData:CodeDataInterface[]){
        console.log("Generating ZIP archive...");
        for(const code of codeData){
            this.zip.file(code.fileName, code.code);
        }
        const content = await this.zip.generateAsync({type:"nodebuffer"});
        this.content = content;
    }

    async generateZipWithFolders(folderCodeData: { [folder: string]: CodeDataInterface[] }) {
        for (const folder in folderCodeData) {
            const codeArray = folderCodeData[folder];
            for (const code of codeArray) {
                // Use PathStandardizer to ensure consistent path handling
                const standardizedCode = PathStandardizer.validateCodeDataInterface(code);
                const filePath = this.buildFilePath(standardizedCode.filePath, standardizedCode.fileName);
                this.zip.file(filePath, standardizedCode.code);
            }
        }
        // Use 'nodebuffer' for Node.js environments to avoid invalid zip files
        const content = await this.zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
        this.content = content;
    }

    /**
     * Generate a streaming ZIP without buffering the entire archive in memory
     */
    generateZipStreamWithFolders(folderCodeData: { [folder: string]: CodeDataInterface[] }): NodeJS.ReadableStream {
        // Re-initialize to ensure a fresh archive for each stream
        this.zip = new JSZip();

        for (const folder in folderCodeData) {
            const codeArray = folderCodeData[folder];
            for (const code of codeArray) {
                // Use PathStandardizer to ensure consistent path handling
                const standardizedCode = PathStandardizer.validateCodeDataInterface(code);
                const filePath = this.buildFilePath(standardizedCode.filePath, standardizedCode.fileName);
                this.zip.file(filePath, standardizedCode.code);
            }
        }

        // Stream files directly
        return this.zip.generateNodeStream({ streamFiles: true, compression: "DEFLATE" });
    }

    /**
     * Build the full file path for ZIP entry
     */
    private buildFilePath(filePath: string, fileName: string): string {
        if (!filePath || filePath === '') {
            return fileName;
        }
        return `${filePath}/${fileName}`;
    }

    /**
     * Returns the generated zip file as a Buffer (for Node.js)
     */
    getZip(): Buffer | null {
        return this.content;
    }
}

export default ZipGenerator;