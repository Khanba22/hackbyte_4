export interface MetaDataInterface{
    authentication:boolean;
    authenticationMethods:{
      emailPassword:boolean,
      googleAuth:boolean,
    },
    fileStorage:boolean;
    databaseType:'postgresql' | 'mysql' | 'sqlite' | 'mongodb',
    storageType:"AWS S3" | "Google Cloud" | "Azure File Storage",
    rateLimiterEnabled:boolean;
    rateLimiterConfig?: {
        windowMs: number; // Time window in milliseconds
        maxRequests: number; // Maximum number of requests allowed within the time window
        standardHeaders?: boolean; // Whether to send rate limit info in the `RateLimit-*` headers
        max:number,
        legacyHeaders?: boolean; // Whether to send rate limit info in the `X-RateLimit-*` headers
        message?: string; // Custom message to send when the rate limit is exceeded
        skipFailedRequests?: boolean; // Whether to skip failed requests (e.g., 4xx responses) when counting requests
    };
    corsEnabled:boolean;
    corsConfig?: {
      allowedMethods: ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[];
      allowedHeaders: string[];
      allowedOrigins: string[];
      allowCredentials: boolean; // Whether to allow credentials (cookies, authorization headers, etc.)
      maxAge?: number; // Optional, specifies how long the results of a preflight request can be cached
      preflightContinue?: boolean; // Optional, if true, the preflight request will not end the response
      optionsSuccessStatus?: number; // Optional, status code to use for successful OPTIONS requests
    };
}