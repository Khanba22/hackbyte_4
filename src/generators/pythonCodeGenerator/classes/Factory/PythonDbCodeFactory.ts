import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { DB_ENGINE_TEMPLATE } from "../../templates/indexTemplates/dbEngineTemplate";

class PythonDbCodeFactory extends CodeFactory {
  /**
   * Generates the core database setup file (db.py) for SQLAlchemy.
   */
  generateCode(): CodeDataInterface[] {
    return [
      {
        fileName: "db.py",
        code: this.generateDBClient(),
        filePath: "src/lib", // Will be converted to src/lib by ensureSrcFolderStructure
      },
    ];
  }

  /**
   * Generates the Python code for the SQLAlchemy engine, session maker,
   * and a FastAPI dependency for session management.
   */
  private generateDBClient(): string {
    return DB_ENGINE_TEMPLATE;
  }
}

export default PythonDbCodeFactory;
