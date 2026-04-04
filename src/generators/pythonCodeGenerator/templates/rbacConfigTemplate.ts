/**
 * RBAC Configuration Template (Python)
 * Generates the rbac.json configuration file for role-based access control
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
      "user": ["id", "email", "name", "created_at", "updated_at"],
      "guest": ["id", "name"]
    }
  }
}
`;

