import * as fs from 'fs';
import * as pathModule from 'path';
import { CodeDataInterface } from '../../interfaces/CodeDataInterface';

class FileGenerator{
    generateFiles(codeData:CodeDataInterface[],path:string){
        codeData.forEach(code => {
            const filePath = `${path}/${code.fileName}`;
            const dir = pathModule.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(filePath, code.code);
        });
    }
}

export default FileGenerator;