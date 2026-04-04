export const QUERY_TYPES = [
  "AddModel",
  "RemoveModel",
  "AddProperty",
  "RemoveProperty",
  "EditProperty",
  "UpdateProperty",
  "GetModel",
  "GetProperty",
  "ListModels",
  "ListProperties",
  "BulkAddModels",
] as const;

export const PROPERTY_TYPES = ["String", "Number", "Boolean", "Date", "File", "Reference"] as const;

export const EDITABLE_FIELDS = [
  "name",
  "type",
  "required",
  "isArray",
  "reference",
  "unique",
  "enum",
  "default",
  "index",
  "min",
  "max",
  "match",
  "minLength",
  "maxLength",
] as const;

export const ACTION_KEYWORDS = [
  "create",
  "add",
  "remove",
  "delete",
  "update",
  "edit",
  "change",
  "modify",
  "build",
  "generate",
  "make",
  "set",
] as const;