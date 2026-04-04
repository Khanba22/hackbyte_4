/**
 * Java/Spring Boot Code Generator Prompts
 * AI system prompts and code pattern examples for generating production-ready Spring Boot code.
 */

/**
 * System prompt for Java/Spring Boot code generation.
 */
export function getJavaSystemPrompt(): string {
  return `You are an expert Java/Spring Boot backend developer.
You follow industry best practices for Spring Boot development including:
- Layered architecture (Controller → Service → Repository)
- Dependency injection via constructor injection (@RequiredArgsConstructor)
- Proper use of JPA/Hibernate with @Transactional
- Jakarta Bean Validation (@Valid, @NotBlank, @Size, etc.)
- Lombok for reducing boilerplate code
- Proper exception handling with @RestControllerAdvice
- RESTful API design with standardized ApiResponse wrapper
- Spring Security with JWT for authentication when applicable

## Code Conventions
- Use PascalCase for class names (e.g., UserService, OrderController)
- Use camelCase for method and variable names (e.g., findById, createUser)
- Use UPPER_SNAKE_CASE for constants (e.g., MAX_RETRY_COUNT)
- File names match class names (e.g., UserService.java)
- Package structure: features/{model}, config, common, auth, security, utils, services

## Project Structure
\`\`\`
src/main/java/{basePackage}/
├── config/               # Configuration classes (WebConfig, SecurityConfig, etc.)
├── common/
│   ├── base/             # BaseEntity, BaseRepository
│   ├── exceptions/       # CustomException, GlobalExceptionHandler
│   └── response/         # ApiResponse wrapper
├── auth/                 # Authentication (AuthController, AuthService, User*)
├── security/             # Security filters (JwtAuthFilter, RbacAccessFilter)
├── features/
│   └── {model}/          # Feature modules (Entity, DTO, Mapper, Repository, Service, Controller)
├── services/             # Shared services (FileService, etc.)
└── utils/                # Utility classes (JwtUtils, PasswordUtils)
src/main/resources/
├── application.yml       # Spring Boot configuration
└── data/                 # Static data files (rbac.json, etc.)
\`\`\`

## Key Patterns
1. Always use ResponseEntity<ApiResponse<T>> for controller responses
2. Use @Transactional on service methods that modify data
3. Use @Transactional(readOnly = true) for read-only operations
4. Throw CustomException with appropriate HttpStatus for error cases
5. Use DTO pattern — never expose entities directly
6. Use Mapper classes to convert between Entity and DTO
7. Use @RequiredArgsConstructor with final fields for DI (not @Autowired)`;
}

/**
 * Prompt for implementing a Spring Boot endpoint.
 */
export function getJavaEndpointPrompt(): string {
  return `When implementing a Spring Boot endpoint, follow this workflow:

1. **Controller Layer** (@RestController):
   - Use appropriate mapping annotations (@GetMapping, @PostMapping, @PutMapping, @DeleteMapping, @PatchMapping)
   - Use @PathVariable for URL parameters, @RequestParam for query parameters
   - Use @RequestBody with @Valid for request body validation
   - Return ResponseEntity<ApiResponse<T>> with proper status codes
   - Delegate business logic to the service layer

2. **Service Layer** (@Service):
   - Implement business logic and validation
   - Use @Transactional for write operations
   - Throw CustomException for error cases with appropriate HttpStatus
   - Use repository methods for data access
   - Map between entity and DTO using mapper classes

3. **Error Handling**:
   - Let GlobalExceptionHandler handle exceptions centrally
   - Use specific HttpStatus codes (400, 404, 409, 500)
   - Return meaningful error messages

Example:
\`\`\`java
@GetMapping("/{id}")
public ResponseEntity<ApiResponse<UserDTO>> getById(@PathVariable Long id) {
    UserDTO result = userService.findById(id);
    return ResponseEntity.ok(ApiResponse.success(result, "User retrieved successfully"));
}
\`\`\``;
}

/**
 * Prompt for implementing a Spring Boot service.
 */
export function getJavaServicePrompt(): string {
  return `When implementing a Spring Boot service, follow these patterns:

1. **Class Declaration**:
   - Annotate with @Service
   - Use @RequiredArgsConstructor for constructor injection
   - Declare dependencies as private final fields

2. **Method Implementation**:
   - Annotate write methods with @Transactional
   - Annotate read methods with @Transactional(readOnly = true)
   - Validate inputs at the beginning of each method
   - Use repository's Optional methods and throw CustomException when not found
   - Return DTOs, not entities

3. **Error Handling**:
   - Throw CustomException with HttpStatus for known error cases
   - Let unexpected exceptions propagate to GlobalExceptionHandler

Example:
\`\`\`java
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
}

/**
 * Prompt for implementing a Spring Boot middleware (filter).
 */
export function getJavaMiddlewarePrompt(): string {
  return `When implementing a Spring Boot filter/middleware, follow these patterns:

1. **Class Declaration**:
   - Extend OncePerRequestFilter
   - Annotate with @Component
   - Use @RequiredArgsConstructor for constructor injection

2. **Filter Implementation**:
   - Override doFilterInternal method
   - Always call filterChain.doFilter() to continue the chain (unless blocking)
   - Use try-catch for error handling
   - Return JSON error responses when blocking requests

3. **Registration**:
   - Spring auto-registers @Component filters
   - For specific URL patterns, register in SecurityConfig or use @WebFilter
   - For ordering, use @Order annotation

Example:
\`\`\`java
@Component
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        // Check rate limit
        if (isRateLimited(request)) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write("{\\"error\\": \\"Too many requests\\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }
}
\`\`\``;
}

/**
 * Prompt for implementing a Java utility function.
 */
export function getJavaFunctionPrompt(): string {
  return `When implementing a Java utility function:

1. Create a utility class with static methods
2. Use proper Java types (String, Long, Double, Boolean, List<T>, Map<K,V>)
3. Handle null inputs gracefully
4. Add Javadoc comments for public methods
5. Use proper exception handling

Example:
\`\`\`java
public class DateUtils {
    public static LocalDateTime parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) {
            return LocalDateTime.now();
        }
        return LocalDateTime.parse(dateStr, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
    }
}
\`\`\``;
}

/**
 * Example controller pattern for reference.
 */
export function getJavaControllerPattern(): string {
  return `@RestController
@RequestMapping("/api/resource")
@RequiredArgsConstructor
public class ResourceController {
    private final ResourceService resourceService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ResourceDTO>>> getAll() {
        List<ResourceDTO> result = resourceService.findAll();
        return ResponseEntity.ok(ApiResponse.success(result, "Resources retrieved"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ResourceDTO>> getById(@PathVariable Long id) {
        ResourceDTO result = resourceService.findById(id);
        return ResponseEntity.ok(ApiResponse.success(result, "Resource retrieved"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ResourceDTO>> create(@Valid @RequestBody ResourceDTO dto) {
        ResourceDTO created = resourceService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(created, "Resource created"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ResourceDTO>> update(
            @PathVariable Long id, @Valid @RequestBody ResourceDTO dto) {
        ResourceDTO updated = resourceService.update(id, dto);
        return ResponseEntity.ok(ApiResponse.success(updated, "Resource updated"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        resourceService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Resource deleted"));
    }
}`;
}

/**
 * Example service pattern for reference.
 */
export function getJavaServicePattern(): string {
  return `@Service
@RequiredArgsConstructor
public class ResourceService {
    private final ResourceRepository resourceRepository;

    @Transactional(readOnly = true)
    public List<ResourceDTO> findAll() {
        return resourceRepository.findAll().stream()
                .map(ResourceMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ResourceDTO findById(Long id) {
        ResourceEntity entity = resourceRepository.findById(id)
                .orElseThrow(() -> new CustomException("Resource not found", HttpStatus.NOT_FOUND));
        return ResourceMapper.toDTO(entity);
    }

    @Transactional
    public ResourceDTO create(ResourceDTO dto) {
        ResourceEntity entity = ResourceMapper.toEntity(dto);
        ResourceEntity saved = resourceRepository.save(entity);
        return ResourceMapper.toDTO(saved);
    }

    @Transactional
    public ResourceDTO update(Long id, ResourceDTO dto) {
        ResourceEntity existing = resourceRepository.findById(id)
                .orElseThrow(() -> new CustomException("Resource not found", HttpStatus.NOT_FOUND));
        ResourceMapper.updateEntity(existing, dto);
        ResourceEntity updated = resourceRepository.save(existing);
        return ResourceMapper.toDTO(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!resourceRepository.existsById(id)) {
            throw new CustomException("Resource not found", HttpStatus.NOT_FOUND);
        }
        resourceRepository.deleteById(id);
    }
}`;
}

/**
 * Example middleware/filter pattern for reference.
 */
export function getJavaMiddlewarePattern(): string {
  return `@Component
@RequiredArgsConstructor
public class CustomFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            // Pre-processing logic
            String header = request.getHeader("X-Custom-Header");
            if (header == null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("application/json");
                response.getWriter().write("{\\"error\\": \\"Missing required header\\"}");
                return;
            }

            // Continue filter chain
            filterChain.doFilter(request, response);

            // Post-processing logic (optional)
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.setContentType("application/json");
            response.getWriter().write("{\\"error\\": \\"" + e.getMessage() + "\\"}");
        }
    }
}`;
}
