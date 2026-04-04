/**
 * JavaPromptFeeder - Java/Spring Boot specific prompt generation
 * Implements language-specific conventions for Spring Boot backend development
 */

import { EntityCategory } from '@/interfaces/codeeditingservice/EntityInterfaces';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import {
  PromptFeeder,
  FolderConventions,
  NamingConventions,
  ImportPatterns,
  FileNamingPatterns
} from './PromptFeeder';

/**
 * JavaPromptFeeder - Java/Spring Boot specific implementation
 */
export class JavaPromptFeeder extends PromptFeeder {
  constructor() {
    super(Runtime.JAVA);
  }

  /**
   * Get folder structure conventions for Java/Spring Boot
   */
  getFolderConventions(): FolderConventions {
    return {
      services: 'src/main/java/services',
      controllers: 'src/main/java/features',
      middlewares: 'src/main/java/security',
      routes: 'src/main/java/features', // In Spring, routes are defined via annotations on controllers
      models: 'src/main/java/features',
      utils: 'src/main/java/utils',
      config: 'src/main/java/config',
      interfaces: 'src/main/java/common',
      schemas: 'src/main/java/features',
    };
  }

  /**
   * Get naming conventions for Java/Spring Boot
   */
  getNamingConventions(): NamingConventions {
    return {
      fileCase: 'PascalCase',
      classCase: 'PascalCase',
      functionCase: 'camelCase',
      variableCase: 'camelCase',
      constantCase: 'UPPER_SNAKE_CASE',
      fileExtension: '.java',
    };
  }

  /**
   * Get import patterns for Java/Spring Boot
   */
  getImportPatterns(): ImportPatterns {
    return {
      example: `import com.example.app.features.user.UserService;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;`,
      pathAlias: undefined,
      preferRelative: false,
      template: 'import {{path}}.{{imports}};',
    };
  }

  /**
   * Get file naming patterns for Java/Spring Boot
   */
  getFileNamingPatterns(): FileNamingPatterns {
    return {
      route: '{Name}Controller.java', // Routes are embedded in controllers via annotations
      service: '{Name}Service.java',
      controller: '{Name}Controller.java',
      middleware: '{Name}Filter.java',
      function: '{Name}Utils.java',
      schema: '{Name}Entity.java',
    };
  }

  /**
   * Get code pattern examples for Java entities
   */
  getCodePatternExamples(entityType: EntityCategory): string {
    switch (entityType) {
      case 'service':
        return `\`\`\`java
// Service Pattern - Spring Boot
@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserDTO findById(Long id) {
        UserEntity entity = userRepository.findById(id)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
        return UserMapper.toDTO(entity);
    }

    @Transactional
    public UserDTO create(UserDTO dto) {
        UserEntity entity = UserMapper.toEntity(dto);
        UserEntity saved = userRepository.save(entity);
        return UserMapper.toDTO(saved);
    }
}
\`\`\``;

      case 'middleware':
        return `\`\`\`java
// Middleware/Filter Pattern - Spring Boot
@Component
@RequiredArgsConstructor
public class AuthFilter extends OncePerRequestFilter {
    private final JwtUtils jwtUtils;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String token = request.getHeader("Authorization");

        if (token == null || !token.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        // Validate token
        if (jwtUtils.isTokenValid(token.substring(7))) {
            filterChain.doFilter(request, response);
        } else {
            response.setStatus(401);
            response.getWriter().write("{\\"error\\": \\"Invalid token\\"}");
        }
    }
}
\`\`\``;

      case 'endpoint':
        return `\`\`\`java
// Endpoint/Controller Pattern - Spring Boot
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDTO>> getById(@PathVariable Long id) {
        UserDTO result = userService.findById(id);
        return ResponseEntity.ok(ApiResponse.success(result, "User retrieved"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserDTO>> create(@Valid @RequestBody UserDTO dto) {
        UserDTO created = userService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(created, "User created"));
    }
}
\`\`\``;

      case 'function':
        return `\`\`\`java
// Utility Function Pattern - Java
public class ValidationUtils {

    /**
     * Validates email format.
     * @param email Email string to validate
     * @return true if email is valid
     */
    public static boolean validateEmail(String email) {
        if (email == null || email.isEmpty()) {
            return false;
        }
        String emailRegex = "^[A-Za-z0-9+_.-]+@(.+)$";
        return email.matches(emailRegex);
    }

    /**
     * Generates a random string of given length.
     */
    public static String generateRandomString(int length) {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            int idx = (int) (Math.random() * chars.length());
            sb.append(chars.charAt(idx));
        }
        return sb.toString();
    }
}
\`\`\``;

      case 'validation':
        return `\`\`\`java
// Validation Pattern - Spring Boot
// Route registration is done via @RequestMapping annotations on controllers.
// Verify that all @RestController classes are component-scanned.
// Check: SecurityConfig permits required public paths.
// Check: @Valid annotations are used on @RequestBody parameters.
\`\`\``;

      default:
        return `\`\`\`java
// Generic Java Pattern
public class ExampleClass {
    public Object exampleMethod(String param) {
        try {
            // Implementation here
            return result;
        } catch (Exception e) {
            throw new RuntimeException("Error: " + e.getMessage(), e);
        }
    }
}
\`\`\``;
    }
  }

  /**
   * Get the file path for an entity based on Java conventions
   */
  getEntityFilePath(entityType: EntityCategory, entityName: string): string {
    const folders = this.getFolderConventions();
    const fileName = this.formatName(entityName, 'class');

    switch (entityType) {
      case 'service':
        return `${folders.services}/${fileName}Service.java`;
      case 'middleware':
        return `${folders.middlewares}/${fileName}Filter.java`;
      case 'endpoint':
        return `${folders.controllers}/${entityName.toLowerCase()}/${fileName}Controller.java`;
      case 'function':
        return `${folders.utils}/${fileName}Utils.java`;
      default:
        return `src/main/java/${fileName}.java`;
    }
  }

  /**
   * Format a name according to Java conventions
   */
  formatName(name: string, type: 'class' | 'function' | 'file' | 'variable'): string {
    const words = name
      .replace(/[^a-zA-Z0-9]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 0);

    switch (type) {
      case 'class':
      case 'file': // Java files are PascalCase
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');

      case 'function':
      case 'variable':
        return words.map((w, i) => {
          if (i === 0) return w.toLowerCase();
          return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
        }).join('');

      default:
        return name;
    }
  }
}

export default JavaPromptFeeder;
