interface TestPropertyTemplate {
  name: string;
  type: string;
  required: boolean;
  isArray?: boolean;
  reference?: string;
  enumValues?: unknown[];
  defaultValue?: unknown;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
}

interface TestModelTemplate {
  name: string;
  route: string;
  properties: TestPropertyTemplate[];
}

export interface TestSpecTemplateOptions {
  authEnabled: boolean;
  models: TestModelTemplate[];
}

export function testSpecTemplate({ authEnabled, models }: TestSpecTemplateOptions): string {
  const modelsJson = JSON.stringify(models, null, 2);
  const authModeDescription = authEnabled
    ? "Authentication is enabled; the runner will create a test account."
    : "Authentication is disabled; the runner will skip account creation.";

  return `// =============================================================
// Auto-generated Smart API Test Runner
// =============================================================
// This script executes generated CRUD API tests in deterministic order.
// It creates an account (if authentication is enabled), then performs
// create and update operations for each model, respecting dependencies.
// =============================================================

import fs from "fs";
import path from "path";
import { testRunnerConfig } from "./test.config";
import {
  ModelTestConfig,
  OperationPhase,
  OperationResult,
  PropertyTestConfig,
  PropertyKind,
} from "./test.types";

type FetchLike = typeof fetch;

let fetchImpl: FetchLike | null = null;

async function ensureFetch(): Promise<FetchLike> {
  if (fetchImpl) {
    return fetchImpl;
  }

  if (typeof fetch !== "undefined") {
    fetchImpl = fetch;
    return fetchImpl;
  }

  const { default: nodeFetch } = await import("node-fetch");
  fetchImpl = nodeFetch as unknown as FetchLike;
  return fetchImpl!;
}

const models: ModelTestConfig[] = ${modelsJson};

const ENTITIES_PER_MODEL = Math.max(Number(testRunnerConfig.entitiesPerModel ?? 1) || 1, 1);

const foreignKeyPool: Record<string, Array<number | string>> = {};
const entityPool: Record<string, Array<{ id: number | string; record: any }>> = {};
const results: OperationResult[] = [];
let authToken: string | null = null;
const modelLookup: Record<string, ModelTestConfig> = {};

for (const model of models) {
  modelLookup[model.name.trim().toLowerCase()] = model;
}

async function parseJson(response: any): Promise<any> {
  if (!response || typeof response.json !== "function") {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function extractToken(payload: any): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const candidates = [
    payload?.token,
    payload?.accessToken,
    payload?.data?.token,
    payload?.data?.accessToken,
    payload?.result?.token,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.length > 0) {
      return candidate;
    }
  }

  return null;
}

function normaliseKey(value: string): string {
  return value.trim().toLowerCase();
}

function baseApiUrl(): string {
  return testRunnerConfig.backendBaseUrl;
}

function recordResult(result: OperationResult): void {
  results.push(result);
  const prefix = result.success ? "✅" : "❌";
  const phase = result.phase.padEnd(6, " ");
  const model = result.modelName === "__auth__" ? "Auth" : result.modelName;
  const http = \`[status=\${result.status}]\`;
  const message = result.message;
  if (result.success) {
    console.log(\`\${prefix} \${phase} \${model}: \${message} \${http}\`);
  } else {
    console.error(\`\${prefix} \${phase} \${model}: \${message} \${http}\`);
    if (result.details) {
      console.error("   ↳ details:", result.details);
    }
    if (result.errors) {
      console.error("   ↳ errors:", JSON.stringify(result.errors));
    }
  }
}

function sanitiseUsernameSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function buildUsername(baseEmail: string, uniqueSuffix: number, maxLength = 20): string {
  const [local] = baseEmail.split("@");
  const sanitised = sanitiseUsernameSegment(local) || "user";
  const uniqueTag = uniqueSuffix.toString(36).slice(-4);
  if (!uniqueTag) {
    return sanitised.slice(0, maxLength);
  }

  const separator = "_";
  const available = Math.max(maxLength - uniqueTag.length - separator.length, 1);
  const trimmedBase = sanitised.slice(0, available);
  return trimmedBase + separator + uniqueTag;
}

function registerEntity(modelName: string, id: number | string, record: any): void {
  const key = normaliseKey(modelName);
  if (!entityPool[key]) {
    entityPool[key] = [];
  }

  entityPool[key].push({ id, record });

  if (!foreignKeyPool[key]) {
    foreignKeyPool[key] = [];
  }

  if (!foreignKeyPool[key].includes(id)) {
    foreignKeyPool[key].push(id);
  }

  console.log("Registered entity", { modelName, id, keys: Object.keys(foreignKeyPool) });
}

function resolveEntityId(modelName: string, index = 0): number | string | undefined {
  const key = normaliseKey(modelName);
  const entity = entityPool[key]?.[index];
  return entity?.id;
}

function resolveReferenceIds(reference: string): Array<number | string> {
  const key = normaliseKey(reference);
  return foreignKeyPool[key] ?? [];
}

async function ensureDependencies(fetcher: FetchLike, model: ModelTestConfig): Promise<{ ok: boolean; missing: string[] }> {
  if (!model.dependencies || model.dependencies.length === 0) {
    return { ok: true, missing: [] };
  }

  const missing: string[] = [];

  for (const dependency of model.dependencies) {
    let ids = resolveReferenceIds(dependency.model);
    if (dependency.required && ids.length === 0) {
      const referencedModel = getModelConfig(dependency.model);
      if (referencedModel) {
        console.log("Dependency missing for", model.name, "->", dependency.model, " | attempting to hydrate.");
        const fallbackRecord = await fetchLatestEntityRecord(fetcher, referencedModel);
        if (fallbackRecord) {
          const identifier = extractIdentifier(fallbackRecord);
          if (identifier !== undefined) {
            registerEntity(referencedModel.name, identifier, fallbackRecord);
            ids = resolveReferenceIds(dependency.model);
          }
        }
      }

      if (ids.length === 0) {
        missing.push(dependency.property + " -> " + dependency.model);
      }
    }
  }

  return { ok: missing.length === 0, missing };
}

function getModelConfig(modelName: string): ModelTestConfig | undefined {
  return modelLookup[modelName.trim().toLowerCase()];
}

function extractIdentifier(data: any): number | string | undefined {
  if (!data) {
    return undefined;
  }

  const queue: any[] = [data];
  const seen = new Set<any>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current)) {
      continue;
    }
    seen.add(current);

    if (typeof current === "number" || typeof current === "string") {
      return current;
    }

    if (Array.isArray(current)) {
      for (const item of current) {
        if (item !== undefined) {
          queue.push(item);
        }
      }
      continue;
    }

    if (typeof current === "object") {
      for (const [key, value] of Object.entries(current)) {
        const keyLower = key.toLowerCase();
        if (keyLower === "id" || keyLower.endsWith("id")) {
          if (typeof value === "number" || (typeof value === "string" && value.length > 0)) {
            return value;
          }
        }
        if (value && (typeof value === "object" || Array.isArray(value))) {
          queue.push(value);
        }
      }
    }
  }

  return undefined;
}

async function fetchLatestEntityRecord(fetcher: FetchLike, model: ModelTestConfig): Promise<any | null> {
  try {
    console.log("Attempting fallback fetch for", model.name);
    const response = await fetcher(baseApiUrl() + "/" + model.route + "?page=1&limit=1&sort=-id", {
      method: "GET",
      headers: buildHeaders(),
    });

    if (!response.ok) {
      console.warn("Fallback fetch failed for", model.name, "with status", response.status);
      return null;
    }

    const body = await parseJson(response);
    const collection = Array.isArray(body?.data)
      ? body.data
      : Array.isArray(body?.result)
        ? body.result
        : Array.isArray(body)
          ? body
          : null;

    if (Array.isArray(collection) && collection.length > 0) {
      return collection[0];
    }
  } catch (error) {
    console.warn("Failed to fetch fallback entity for", model.name, error);
  }

  return null;
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (authToken) {
    headers["Authorization"] = authToken.startsWith("Bearer ")
      ? authToken
      : \`Bearer \${authToken}\`;
  }

  return headers;
}

function buildPayload(model: ModelTestConfig, phase: "create" | "update", iteration: number): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const timestamp = Date.now() + iteration;

  for (const property of model.properties) {
    try {
      const value = resolvePropertyValue(property, model.name, phase, timestamp, iteration);
      if (value !== undefined) {
        payload[property.name] = value;
      } else if (property.required) {
        const message = "Required property " + property.name + " generated undefined value";
        throw new Error(message);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error("[" + model.name + "] Unable to produce payload for property " + property.name + ": " + message);
    }
  }

  return payload;
}

function generateStringMatchingRegex(pattern: string, minLength: number | undefined, maxLength: number | undefined, iteration: number, timestamp: number, unique: boolean | undefined): string {
  const uniqueSuffix = unique ? String(timestamp + iteration).replace(/[^a-zA-Z0-9]/g, "") : String(iteration);
  
  const patternLower = pattern.toLowerCase();
  
  if (patternLower.includes("email") || pattern.includes("@")) {
    const cleanSuffix = uniqueSuffix.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10);
    const base = "test" + cleanSuffix + "@example.com";
    if (maxLength && base.length > maxLength) {
      const localPart = "t" + cleanSuffix.slice(0, Math.max(1, maxLength - 13));
      return localPart + "@example.com";
    }
    return base;
  }
  
  if (patternLower.includes("username") || patternLower.includes("user")) {
    let cleanSuffix = uniqueSuffix.replace(/[^a-zA-Z0-9]/g, "");
    const basePrefix = "user";
    if (maxLength) {
      const availableLength = maxLength - basePrefix.length;
      if (availableLength > 0) {
        cleanSuffix = cleanSuffix.slice(0, availableLength);
      } else {
        cleanSuffix = "";
      }
    }
    let base = basePrefix + cleanSuffix;
    if (minLength && base.length < minLength) {
      const pad = minLength - base.length;
      base = base + "x".repeat(Math.min(pad, 10));
    }
    return adjustStringLength(base, minLength, maxLength);
  }
  
  if (pattern.match(/^[a-zA-Z0-9_]+$/)) {
    const cleanSuffix = uniqueSuffix.replace(/[^a-zA-Z0-9_]/g, "");
    const base = "val" + cleanSuffix;
    return adjustStringLength(base, minLength, maxLength);
  }
  
  if (pattern.includes("^[a-zA-Z0-9]") || pattern.includes("[a-zA-Z0-9]")) {
    const cleanSuffix = uniqueSuffix.replace(/[^a-zA-Z0-9]/g, "");
    const base = "val" + cleanSuffix;
    return adjustStringLength(base, minLength, maxLength);
  }
  
  if (pattern.includes("[0-9]") && !pattern.includes("[a-zA-Z]")) {
    const cleanSuffix = uniqueSuffix.replace(/[^0-9]/g, "");
    const base = "1" + cleanSuffix;
    return adjustStringLength(base, minLength, maxLength);
  }
  
  const cleanSuffix = uniqueSuffix.replace(/[^a-zA-Z0-9_]/g, "");
  const base = "test" + cleanSuffix;
  return adjustStringLength(base, minLength, maxLength);
}

function adjustStringLength(value: string, minLength: number | undefined, maxLength: number | undefined): string {
  let adjusted = value;
  
  if (maxLength && adjusted.length > maxLength) {
    adjusted = adjusted.slice(0, maxLength);
  }
  
  if (minLength && adjusted.length < minLength) {
    const padChar = /[a-zA-Z]/.test(adjusted) ? "x" : "0";
    adjusted = adjusted.padEnd(minLength, padChar);
  }
  
  return adjusted;
}

function resolvePropertyValue(
  property: PropertyTestConfig,
  modelName: string,
  phase: "create" | "update",
  timestamp: number,
  iteration: number
): unknown {
  const generateValue = (): unknown => {
    switch (property.type as PropertyKind) {
      case "String": {
        if (Array.isArray(property.enumValues) && property.enumValues.length > 0) {
          const enumIndex = phase === "create"
            ? iteration % property.enumValues.length
            : Math.min((iteration + 1) % property.enumValues.length, property.enumValues.length - 1);
          const rawValue = property.enumValues[enumIndex];
          if (typeof rawValue === "string") {
            const trimmed = rawValue.trim();
            if (trimmed.length === 0) {
              return trimmed;
            }
            const normalised = trimmed
              .replace(/[\s\-]+/g, "_")
              .replace(/[^\w]/g, "_")
              .replace(/__+/g, "_")
              .replace(/^_+|_+$/g, "")
              .toUpperCase();
            return normalised.length > 0 ? normalised : trimmed.toUpperCase();
          }
          return rawValue;
        }

        let candidate: string;
        if (property.match) {
          candidate = generateStringMatchingRegex(property.match, property.minLength, property.maxLength, iteration, timestamp, property.unique);
        } else {
          const uniqueSuffix = property.unique ? String(timestamp + iteration) : String(iteration);
          const baseValueRaw = modelName + "-" + property.name + "-" + phase + "-" + uniqueSuffix;
          candidate = baseValueRaw.replace(/[^a-zA-Z0-9_-]/g, "");
          candidate = adjustStringLength(candidate, property.minLength, property.maxLength);
        }

        if (property.isArray) {
          return [candidate];
        }
        return candidate;
      }

      case "Number": {
        const minValue = typeof property.min === "number" ? property.min : undefined;
        const maxValue = typeof property.max === "number" ? property.max : undefined;
        const defaultValue = typeof property.defaultValue === "number" ? property.defaultValue : undefined;
        
        let base: number;
        if (defaultValue !== undefined) {
          base = defaultValue;
        } else if (minValue !== undefined) {
          base = minValue;
        } else {
          base = 1;
        }
        
        if (maxValue !== undefined && maxValue < base) {
          base = maxValue;
        }
        
        const span = maxValue !== undefined ? maxValue - base : undefined;
        let result: number;
        
        if (span !== undefined && span >= 0) {
          result = base + (iteration % (span + 1));
        } else {
          result = base + iteration;
        }
        
        if (property.isArray) {
          return [result];
        }
        return result;
      }

      case "Boolean": {
        const value = phase === "create" ? iteration % 2 === 0 : iteration % 2 !== 0;
        if (property.isArray) {
          return [value];
        }
        return value;
      }

      case "Date": {
        if (!property.required && phase === "update") {
          return undefined;
        }
        let date: Date;
        const propertyNameLower = property.name.toLowerCase();
        if (propertyNameLower.includes("birth") || propertyNameLower.includes("ofbirth")) {
          const yearsAgo = 20 + (iteration % 50);
          const monthsAgo = iteration % 12;
          const daysAgo = iteration % 30;
          date = new Date();
          date.setFullYear(date.getFullYear() - yearsAgo);
          date.setMonth(date.getMonth() - monthsAgo);
          date.setDate(date.getDate() - daysAgo);
        } else {
          const dateMs = timestamp + iteration * 1000;
          date = new Date(dateMs);
          if (isNaN(date.getTime())) {
            date = new Date();
          }
        }
        const isoString = date.toISOString();
        if (property.isArray) {
          return [isoString];
        }
        return isoString;
      }

      case "File": {
        const filePath = "test.txt";
        if (property.isArray) {
          return [filePath];
        }
        return filePath;
      }

      case "Reference": {
        if (!property.reference) {
          if (property.required) {
            throw new Error("Missing reference target");
          }
          return undefined;
        }

        const ids = resolveReferenceIds(property.reference);
        if (ids.length === 0) {
          if (property.required) {
            throw new Error("No available foreign keys for reference " + property.reference + " in model " + modelName);
          }
          return undefined;
        }

        if (property.isArray) {
          const maxItems = Math.min(iteration + 1, ids.length);
          return ids.slice(0, maxItems).map((value) => (value != null ? String(value) : value));
        }

        const index = Math.min(iteration, ids.length - 1);
        const selected = ids[index];
        return selected != null ? String(selected) : selected;
      }

      default: {
        const defaultValue = property.defaultValue;
        if (defaultValue !== undefined) {
          if (property.isArray) {
            return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
          }
          return defaultValue;
        }
        return null;
      }
    }
  };

  if (!property.required && phase === "update") {
    return undefined;
  }

  return generateValue();
}

async function performAuth(fetcher: FetchLike): Promise<void> {
  const auth = testRunnerConfig.auth;
  if (!auth.enabled) {
    return;
  }

  const base = baseApiUrl();
  const registerEndpoint = auth.registerEndpoint || "/auth/register";
  const loginEndpoint = (auth.loginEndpoint ?? "").trim();
  const uniqueSuffix = Date.now();
  const [local, domain] = auth.credentials.email.split("@");
  const email = domain
    ? local + "+test+" + String(uniqueSuffix) + "@" + domain
    : auth.credentials.email + "+" + String(uniqueSuffix) + "@example.com";
  const password = auth.credentials.password;
  const username = buildUsername(email, uniqueSuffix);

  const payload = { email, username, password };

  const registerResponse = await fetcher(base + registerEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const registerBody = await parseJson(registerResponse);
  const registerSuccess = registerResponse.ok;

  if (registerSuccess) {
    const token = extractToken(registerBody);
    if (token) {
      authToken = token;
    }
  }

  recordResult({
    modelName: "__auth__",
    phase: "AUTH",
    status: registerResponse.status,
    success: registerSuccess,
    message: registerSuccess ? "Test account created successfully" : "Account creation failed",
    details: registerBody?.message,
    errors: registerSuccess ? undefined : registerBody,
    url: base + registerEndpoint,
    requestJson: payload,
    responseJson: registerBody,
  });

  const shouldAttemptLogin = loginEndpoint.length > 0 && !authToken;
  if (!shouldAttemptLogin) {
    return;
  }

  const loginResponse = await fetcher(base + loginEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const loginBody = await parseJson(loginResponse);
  const loginSuccess = loginResponse.ok;

  if (loginSuccess) {
    const token = extractToken(loginBody);
    if (token) {
      authToken = token;
    }
  }

  recordResult({
    modelName: "__auth__",
    phase: "AUTH",
    status: loginResponse.status,
    success: loginSuccess && Boolean(authToken),
    message: loginSuccess
      ? authToken
        ? "Login succeeded"
        : "Login succeeded but no token returned"
      : "Login failed",
    details: loginBody?.message,
    errors: loginSuccess ? undefined : loginBody,
    url: base + loginEndpoint,
    requestJson: { email, password },
    responseJson: loginBody,
  });
}

async function performCreate(fetcher: FetchLike, model: ModelTestConfig, iteration: number): Promise<void> {
  let payload: Record<string, unknown>;

  try {
    const dependencyCheck = await ensureDependencies(fetcher, model);
    if (!dependencyCheck.ok) {
      const missingMessage = "Missing dependencies: " + dependencyCheck.missing.join(", ");
      console.error("Dependency check failed for", model.name, "→", missingMessage);
      console.error("Current FK pool keys:", Object.keys(foreignKeyPool));
      throw new Error(missingMessage);
    }
    payload = buildPayload(model, "create", iteration);
  } catch (error) {
    recordResult({
      modelName: model.name,
      phase: "CREATE",
      status: 0,
      success: false,
      message: error instanceof Error ? error.message : String(error),
      url: baseApiUrl() + "/" + model.route,
    });
    return;
  }

  const response = await fetcher(baseApiUrl() + "/" + model.route, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    // ignore JSON parsing error
  }
  console.log("Create payload for", model.name, "#"+(iteration+1)+":", JSON.stringify(payload, null, 2));
  console.log("Create response for", model.name, "#"+(iteration+1)+":", JSON.stringify(body, null, 2));

  const success = response.ok;
  let record = body?.data ?? body?.result ?? body;
  let identifier = extractIdentifier(record);

  if (success && identifier === undefined) {
    const fallbackRecord = await fetchLatestEntityRecord(fetcher, model);
    if (fallbackRecord) {
      record = fallbackRecord;
      identifier = extractIdentifier(record);
    }
  }

  if (success && identifier !== undefined) {
    registerEntity(model.name, identifier, record);
  }
  console.log("FK pool keys after create:", Object.keys(foreignKeyPool));

  recordResult({
    id: identifier,
    modelName: model.name,
    phase: "CREATE",
    status: response.status,
    success,
    message: success ? \`Create \${model.name} succeeded\` : \`Create \${model.name} failed\`,
    details: body?.message,
    errors: success ? undefined : body,
    url: baseApiUrl() + "/" + model.route,
    requestJson: payload,
    responseJson: body,
  });
}

async function performUpdate(fetcher: FetchLike, model: ModelTestConfig, iteration: number): Promise<void> {
  const identifier = resolveEntityId(model.name, iteration);
  if (!identifier) {
    recordResult({
      modelName: model.name,
      phase: "UPDATE",
      status: 0,
      success: false,
      message: "No entity available for update (create step likely failed)",
      url: baseApiUrl() + "/" + model.route,
    });
    return;
  }

  let payload: Record<string, unknown>;
  try {
    payload = buildPayload(model, "update", iteration);
  } catch (error) {
    recordResult({
      modelName: model.name,
      phase: "UPDATE",
      status: 0,
      success: false,
      message: error instanceof Error ? error.message : String(error),
      url: baseApiUrl() + "/" + model.route + "/" + identifier,
    });
    return;
  }

  const response = await fetcher(baseApiUrl() + "/" + model.route + "/" + identifier, {
    method: "PUT",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    // ignore JSON parsing error
  }
  console.log("Update response for", model.name, "#"+(iteration+1)+":", JSON.stringify(body, null, 2));

  const success = response.ok;
  const record = body?.data ?? body?.result ?? body;
  if (success && record) {
    registerEntity(model.name, identifier, record);
  }
  console.log("FK pool keys after update:", Object.keys(foreignKeyPool));
  recordResult({
    id: identifier,
    modelName: model.name,
    phase: "UPDATE",
    status: response.status,
    success,
    message: success ? \`Update \${model.name} succeeded\` : \`Update \${model.name} failed\`,
    details: body?.message,
    errors: success ? undefined : body,
    url: baseApiUrl() + "/" + model.route + "/" + identifier,
    requestJson: payload,
    responseJson: body,
  });
}

function summarise(): void {
  const total = results.length;
  const passed = results.filter((result) => result.success).length;
  const failed = total - passed;

  console.log("\\n================================================");
  console.log("Test Summary");
  console.log("================================================");
  console.log(\`Total operations: \${total}\`);
  console.log(\`Passed: \${passed}\`);
  console.log(\`Failed: \${failed}\`);

  for (const result of results) {
    const statusLabel = result.success ? "PASS" : "FAIL";
    const modelLabel = result.modelName === "__auth__" ? "Auth" : result.modelName;
    console.log(\` - [\${statusLabel}] \${result.phase} \${modelLabel} (HTTP \${result.status})\`);
  }
}

function writeMarkdownReport(): void {
  if (!testRunnerConfig.writeMarkdownReport) {
    return;
  }

  const reportLines: string[] = [];
  const total = results.length;
  const passed = results.filter((result) => result.success).length;
  const failed = total - passed;

  reportLines.push("# API Test Report");
  reportLines.push("");
  reportLines.push(\`- Generated: \${new Date().toISOString()}\`);
  reportLines.push(\`- Total operations: \${total}\`);
  reportLines.push(\`- Passed: \${passed}\`);
  reportLines.push(\`- Failed: \${failed}\`);
  reportLines.push("");

  const modelCounters: Record<string, number> = {};
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const phase = result.phase;
    const model = result.modelName === "__auth__" ? "Auth" : result.modelName;
    const resultLabel = result.success ? "✅ PASSED" : "❌ FAILED";
    const method = phase === "AUTH" ? "POST" : phase === "CREATE" ? "POST" : "PUT";
    
    const modelKey = phase + "_" + model;
    if (!modelCounters[modelKey]) {
      modelCounters[modelKey] = 0;
    }
    modelCounters[modelKey] += 1;
    const iterationNum = modelCounters[modelKey];
    const iterationSuffix = phase !== "AUTH" && iterationNum > 1 ? " (#" + iterationNum + ")" : "";

    reportLines.push("## " + phase + " " + model + iterationSuffix);
    reportLines.push("");

    if (result.url) {
      reportLines.push("**URL:** " + method + " " + result.url);
      reportLines.push("");
    }

    if (result.requestJson) {
      reportLines.push("**Request JSON:**");
      const backtick = String.fromCharCode(96);
      reportLines.push(backtick + backtick + backtick + "json");
      const reqJsonStr = JSON.stringify(result.requestJson, null, 2);
      reportLines.push(reqJsonStr);
      reportLines.push(backtick + backtick + backtick);
      reportLines.push("");
    }

    if (result.responseJson !== undefined) {
      reportLines.push("**Response JSON:**");
      const backtick = String.fromCharCode(96);
      reportLines.push(backtick + backtick + backtick + "json");
      const resJsonStr = JSON.stringify(result.responseJson, null, 2);
      reportLines.push(resJsonStr);
      reportLines.push(backtick + backtick + backtick);
      reportLines.push("");
    }

    reportLines.push("**Result:** " + resultLabel);
    reportLines.push("");
    reportLines.push("---");
    reportLines.push("");
  }

  const reportPath = path.resolve(process.cwd(), testRunnerConfig.reportFileName);
  fs.writeFileSync(reportPath, reportLines.join("\\n"), "utf8");
  console.log(\`📝 Markdown report written to \${reportPath}\`);
}

async function run(): Promise<void> {
  const fetcher = await ensureFetch();
  console.log("================================================");
  console.log("Starting API test workflow");
  console.log("================================================");
  console.log("${authModeDescription}");
  console.log("Create the account");

  await performAuth(fetcher);

  if (models.length === 0) {
    console.warn("No models available for testing.");
    return;
  }

  console.log("Create API phase");
  for (const model of models) {
    for (let i = 0; i < ENTITIES_PER_MODEL; i += 1) {
      console.log("FK pool before create:", Object.keys(foreignKeyPool));
      console.log("→ create API of " + model.name + " (#" + (i + 1) + ")");
      await performCreate(fetcher, model, i);
    }
  }

  console.log("Update API phase");
  for (const model of models) {
    const available = entityPool[normaliseKey(model.name)]?.length ?? 0;
    if (available === 0) {
      console.log("FK pool before update:", Object.keys(foreignKeyPool));
      console.log("→ update API of " + model.name + " skipped (no entities created)");
      continue;
    }

    const updatesToRun = Math.min(available, ENTITIES_PER_MODEL);
    for (let i = 0; i < updatesToRun; i += 1) {
      console.log("FK pool before update:", Object.keys(foreignKeyPool));
      console.log("→ update API of " + model.name + " (#" + (i + 1) + ")");
      await performUpdate(fetcher, model, i);
    }
  }

  summarise();
  writeMarkdownReport();
}

run().catch((error) => {
  console.error("Test runner failed:", error);
  process.exitCode = 1;
});
`;
}

