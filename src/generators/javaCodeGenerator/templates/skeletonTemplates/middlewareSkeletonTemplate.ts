import { MiddlewareInterface } from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';

/**
 * Generates a Java OncePerRequestFilter skeleton for a middleware.
 */
export const getMiddlewareSkeletonTemplate = (
  middleware: MiddlewareInterface,
  handlerFunction?: FunctionInterface,
  backendState?: BackendState
): string => {
  const className = middleware.middlewareName.charAt(0).toUpperCase() +
    middleware.middlewareName.slice(1).replace(/[^a-zA-Z0-9]/g, '') + 'Filter';

  let template = `import jakarta.servlet.FilterChain;\n`;
  template += `import jakarta.servlet.ServletException;\n`;
  template += `import jakarta.servlet.http.HttpServletRequest;\n`;
  template += `import jakarta.servlet.http.HttpServletResponse;\n`;
  template += `import org.springframework.lang.NonNull;\n`;
  template += `import org.springframework.stereotype.Component;\n`;
  template += `import org.springframework.web.filter.OncePerRequestFilter;\n\n`;
  template += `import java.io.IOException;\n\n`;

  // Class doc
  template += `/**\n`;
  if (middleware.description) {
    template += ` * ${middleware.description}\n`;
  } else {
    template += ` * @AI-TODO: Add middleware description\n`;
  }
  template += ` * Type: ${middleware.middlewareType || 'filter'}\n`;
  template += ` * @skeleton true - This filter needs implementation\n`;
  template += ` */\n`;

  template += `@Component\n`;
  template += `public class ${className} extends OncePerRequestFilter {\n\n`;
  template += `    @Override\n`;
  template += `    protected void doFilterInternal(\n`;
  template += `            @NonNull HttpServletRequest request,\n`;
  template += `            @NonNull HttpServletResponse response,\n`;
  template += `            @NonNull FilterChain filterChain\n`;
  template += `    ) throws ServletException, IOException {\n`;
  template += `        // @AI-TODO: IMPLEMENT_FILTER - Complete this filter implementation\n`;
  template += `        try {\n`;

  // Implementation steps
  if (middleware.implementationSteps && middleware.implementationSteps.length > 0) {
    middleware.implementationSteps.forEach(step => {
      template += `            // ${step}\n`;
    });
  } else {
    template += `            // @AI-TODO: Add filter logic here\n`;
  }

  template += `\n            // Continue filter chain\n`;
  template += `            filterChain.doFilter(request, response);\n`;
  template += `        } catch (Exception e) {\n`;
  template += `            logger.error("${className} error: " + e.getMessage());\n`;
  template += `            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);\n`;
  template += `            response.setContentType("application/json");\n`;
  template += `            response.getWriter().write("{\\"error\\": \\"Filter error: " + e.getMessage() + "\\"}");\n`;
  template += `        }\n`;
  template += `    }\n`;
  template += `}\n`;

  return template;
};
