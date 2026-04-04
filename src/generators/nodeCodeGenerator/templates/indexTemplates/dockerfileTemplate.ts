import { MetaDataInterface, DatabaseType, Runtime } from "@/interfaces";

export function dockerfileTemplate(metadata: MetaDataInterface): string {
  const runtime = metadata.runtime || Runtime.NODEJS;
  const databaseType = metadata.databaseType || DatabaseType.MONGODB;

  // Base Dockerfile template for Node.js
  let dockerfile = `# Multi-stage build for optimized production image
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Production stage
FROM node:18-alpine AS production

# Set working directory
WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --only=production

# Copy built files from builder
COPY --from=builder /app/dist ./dist

`;

  // Add Prisma setup if using PostgreSQL or MySQL
  if (databaseType === DatabaseType.POSTGRESQL || databaseType === DatabaseType.MYSQL) {
    dockerfile += `# Copy Prisma schema and generate client
COPY src/prisma ./src/prisma
RUN npx prisma generate

`;
  }

  dockerfile += `# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \\
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "dist/index.js"]
`;

  return dockerfile;
}
