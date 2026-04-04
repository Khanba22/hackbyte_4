import JSZip from "jszip";
import { CodeDataInterface } from "../../interfaces/CodeDataInterface";

class ZipGenerator{
    private zip: JSZip;
    private content: Buffer | null;
    constructor(){
        this.zip = new JSZip();
        this.content = null;
    }

    async generateZip(codeData:CodeDataInterface[]){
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
                let filePath: string;
                if (folder === "/") {
                    filePath = code.fileName;
                } else {
                    filePath = folder ? `${folder}/${code.fileName}` : code.fileName;
                }
                this.zip.file(filePath, code.code);
            }
        }
        // Use 'nodebuffer' for Node.js environments to avoid invalid zip files
        const content = await this.zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
        this.content = content;
    }

    /**
     * Returns the generated zip file as a Buffer (for Node.js)
     */
    getZip(): Buffer | null {
        return this.content;
    }
}

export default ZipGenerator;