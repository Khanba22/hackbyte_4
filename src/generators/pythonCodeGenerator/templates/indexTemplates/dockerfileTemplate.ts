import { MetaDataInterface, DatabaseType } from "@/interfaces";

export function pythonDockerfileTemplate(metadata: MetaDataInterface): string {
  const databaseType = metadata.databaseType || DatabaseType.MONGODB;
  
  // Determine Python base image based on database requirements
  let baseImage = "python:3.11-slim";
  
  // If using PostgreSQL, we might need additional system dependencies
  const needsSystemDeps = databaseType === DatabaseType.POSTGRESQL || databaseType === DatabaseType.MYSQL;
  
  let dockerfile = `# Multi-stage build for optimized production image
FROM ${baseImage} AS builder

# Set working directory
WORKDIR /app

# Install system dependencies for building Python packages
RUN apt-get update && apt-get install -y \\
    gcc \\
    g++ \\
    && rm -rf /var/lib/apt/lists/*

# Copy requirements file
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir --user -r requirements.txt

# Production stage
FROM ${baseImage} AS production

`;

  // Add system dependencies for production if needed
  if (needsSystemDeps) {
    dockerfile += `# Install runtime dependencies
RUN apt-get update && apt-get install -y \\
    libpq5 \\
    default-libmysqlclient-dev \\
    && rm -rf /var/lib/apt/lists/*

`;
  }

  dockerfile += `# Set working directory
WORKDIR /app

# Create non-root user for security
RUN useradd -m -u 1000 pythonuser

# Copy Python packages from builder
COPY --from=builder /root/.local /home/pythonuser/.local

# Copy application code
COPY --chown=pythonuser:pythonuser . .

# Add local bin to PATH
ENV PATH=/home/pythonuser/.local/bin:$PATH

# Switch to non-root user
USER pythonuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health').read()" || exit 1

# Start application
CMD ["python", "main.py"]
`;

  return dockerfile;
}
