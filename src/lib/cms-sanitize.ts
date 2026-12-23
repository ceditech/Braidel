import type { CmsFieldSpec, CmsSectionSchema } from "@/lib/cms-domain";

const MAX_STRING_LENGTH = 4000;
const MAX_LIST_ITEMS = 40;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validates a submitted section value against its schema, stripping anything unrecognized. Returns null if invalid. */
export function sanitizeSectionValue(
  section: CmsSectionSchema,
  value: unknown
): unknown {
  if (section.rootKind === "text") {
    if (typeof value !== "string" || value.length > MAX_STRING_LENGTH) return null;
    return value;
  }

  if (section.rootKind === "object") {
    if (!isPlainObject(value)) return null;
    return sanitizeFields(section.fields, value);
  }

  if (section.rootKind === "stringList") {
    if (!Array.isArray(value) || value.length > MAX_LIST_ITEMS) return null;
    if (!value.every((item) => typeof item === "string" && item.length <= MAX_STRING_LENGTH)) return null;
    return value;
  }

  // rootKind === "list"
  if (!Array.isArray(value) || value.length > MAX_LIST_ITEMS) return null;
  const items: unknown[] = [];
  for (const item of value) {
    if (!isPlainObject(item)) return null;
    items.push(sanitizeFields(section.itemFields, item));
  }
  return items;
}

function sanitizeFields(fields: CmsFieldSpec[], value: Record<string, unknown>) {
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = value[field.key];
    if (field.kind === "text" || field.kind === "textarea") {
      result[field.key] = typeof raw === "string" ? raw.slice(0, MAX_STRING_LENGTH) : "";
    } else if (field.kind === "select") {
      result[field.key] = typeof raw === "string" && field.options.includes(raw) ? raw : field.options[0];
    } else {
      result[field.key] = sanitizeFields(field.fields, isPlainObject(raw) ? raw : {});
    }
  }
  return result;
}
