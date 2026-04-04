export const swaggerTemplate = `import swaggerUi from 'swagger-ui-express';
import { Express, Request, Response } from 'express';
import swaggerDocument from '../docs/swagger.json';
import logger from "@/src/utils/logger";

/**
 * Swagger UI options with JWT authorization support
 */
const swaggerOptions: swaggerUi.SwaggerUiOptions = {
  explorer: true,
  swaggerOptions: {
    persistAuthorization: true, // Persist authorization data in localStorage
    displayRequestDuration: true,
    filter: true,
    syntaxHighlight: {
      theme: 'monokai',
    },
    // Pre-authorize for easier testing
    onComplete: function() {
      // This allows the Authorize button to be clicked to add Bearer token
      logger.info('Swagger UI loaded. Click "Authorize" to add your JWT token.');
    },
  },
  customCss: \`.swagger-ui .topbar { display: none } 
    .swagger-ui .info { margin: 20px 0; }
    .swagger-ui .scheme-container { 
      background: #1f1f1f; 
      padding: 15px;
      border-radius: 4px;
    }\`,
  customSiteTitle: 'API Documentation',
};

/**
 * Setup Swagger documentation with JWT authentication support
 * @param app - Express application instance
 */
export const setupSwagger = (app: Express): void => {
  // Swagger JSON endpoint
  app.get('/api-docs.json', (req: Request, res: Response) => {
    res.json(swaggerDocument);
  });

  // Swagger UI
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, swaggerOptions)
  );

  logger.info('📚 Swagger documentation available at /api-docs');
  logger.info('🔐 To test protected endpoints:');
  logger.info('   1. POST to /api/auth/login or /api/auth/register');
  logger.info('   2. Copy the accessToken from the response');
  logger.info('   3. Click "Authorize" button in Swagger UI');
  logger.info('   4. Enter: Bearer <your-token>');
  logger.info('   5. Click "Authorize" and then "Close"');
};

export default setupSwagger;
`;
