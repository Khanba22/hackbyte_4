
export interface CodeDataInterface{
    code:string;
    fileName:string;
    filePath:string;
    // Database fields (optional for backward compatibility)
    projectId?: string | any; // mongoose.Types.ObjectId or string
    filepath?: string; // Alternative naming for filePath
    filename?: string; // Alternative naming for fileName
    embedding?: number[]; // Vectorized embeddings for semantic search
}