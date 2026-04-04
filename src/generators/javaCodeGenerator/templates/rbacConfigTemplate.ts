/**
 * RBAC Configuration Template for Java/Spring Boot.
 * Generates the rbac.json configuration file for role-based access control.
 */
export const rbacConfigTemplate = `{
  "endpoints": {
    "/api/users": {
      "GET": ["admin", "user"],
      "POST": ["admin"],
      "PUT": ["admin"],
      "PATCH": ["admin"],
      "DELETE": ["admin"]
    }
  },
  "modelKeys": {
    "User": {
      "admin": ["*"],
      "user": ["id", "email", "name", "createdAt", "updatedAt"],
      "guest": ["id", "name"]
    }
  }
}
`;
