import { TaskInterface } from "../entities/schema_blueprints/TaskInterface";
import { JobInterface } from "./JobInterface";
import { ModelInterface } from "../entities/entity_blueprints/ModelInterface";
import { MetaDataInterface } from "../entities/entity_blueprints/MetaDataInterface";
import { CodeDataInterface } from "../codeGeneratorInterfaces/CodeDataInterface";

export interface JobManagerInterface {
  jobs: JobInterface[];

  //   Job CRUD Operations
  createJob: (
    userId: string,
    projectId: string,
    tasks: TaskInterface[],
    models: ModelInterface[],
    metadata: MetaDataInterface
  ) => Promise<JobInterface | null>;
  getJob: (jobId: string) => JobInterface | null;
  updateJob: (jobId: string, job: JobInterface) => void;
  deleteJob: (jobId: string) => void;

  //   Log Adder & Error Adder
  addLog: (jobId: string, log: string) => void;
  addError: (jobId: string, error: string) => void;

  //   Job Status Manager
  startJob: (jobId: string) => void;
  cancelJob: (jobId: string) => void;
  completeJob: (jobId: string) => void;

  //   Code File Manager
  addCodeFile: (jobId: string, codeFiles: CodeDataInterface[]) => void;
  deleteCodeFile: (jobId: string, filePath: string) => void;



}
