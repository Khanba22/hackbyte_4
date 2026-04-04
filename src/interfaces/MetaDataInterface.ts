export interface MetaDataInterface{
    authentication:boolean;
    authenticationMethods:{
      emailPassword:boolean,
      googleAuth:boolean,
    },
    fileStorage:boolean;
    storageType:"S3" | "Firebase ( Not Available )" | "Google Cloud" | "Azure File Storage" | "Others"
}