// The Laravel API uses snake_case field names (like the provider API); the app uses camelCase.
// Converting here, in the one API layer, keeps both sides in their own convention.
// Only object KEYS change. Values (ids, codes like "PRM-02", texts) are never touched.

const toCamel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
const toSnake = (key: string) => key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()

function convertKeys(value: unknown, convert: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item, convert))
  if (value && typeof value === 'object' && !(value instanceof FormData) && !(value instanceof Blob) && !(value instanceof Date)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [convert(key), convertKeys(item, convert)]))
  }
  return value
}

export const camelizeKeys = <T>(value: unknown) => convertKeys(value, toCamel) as T
export const snakeKeys = <T>(value: unknown) => convertKeys(value, toSnake) as T
