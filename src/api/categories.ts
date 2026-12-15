// Service categories (UC-A11 create, UC-A12 edit, UC-A13 delete)
import { ApiError, http, USE_MOCK } from './http'
import { delay } from './mock/data'
import { categories, clone, logActivity } from './mock/db'
import type { Category, CategoryInput } from './types'

// GET /api/admin/categories -> Category[]
export async function listCategories(): Promise<Category[]> {
  if (USE_MOCK) {
    await delay()
    return clone(categories).sort((a, b) => a.sortOrder - b.sortOrder)
  }
  return (await http.get<Category[]>('/admin/categories')).data
}

function nameTaken(input: CategoryInput, exceptId?: string) {
  const name = input.nameEn.trim().toLowerCase()
  return categories.some((item) => item.id !== exceptId && item.nameEn.toLowerCase() === name)
}

// POST /api/admin/categories  CategoryInput -> Category   (422 code "name_taken" if the name exists)
export async function createCategory(input: CategoryInput): Promise<Category> {
  if (USE_MOCK) {
    await delay(700)
    if (nameTaken(input)) throw new ApiError(422, 'name_taken', 'Name taken', { nameEn: 'name_taken' })
    const created: Category = { ...input, id: `cat-${Date.now()}`, sortOrder: Math.max(0, ...categories.map((c) => c.sortOrder)) + 1, providers: 0, openRequests: 0 }
    categories.push(created)
    logActivity('categories', 'categoryCreated', created.nameEn, null, { name: 'categories' })
    return clone(created)
  }
  return (await http.post<Category>('/admin/categories', input)).data
}

// PUT /api/admin/categories/{id}  CategoryInput -> Category
export async function updateCategory(id: string, input: CategoryInput): Promise<Category> {
  if (USE_MOCK) {
    await delay(700)
    const found = categories.find((item) => item.id === id)
    if (!found) throw new ApiError(404, 'not_found', 'Not found')
    if (nameTaken(input, id)) throw new ApiError(422, 'name_taken', 'Name taken', { nameEn: 'name_taken' })
    Object.assign(found, input)
    logActivity('categories', 'categoryUpdated', found.nameEn, null, { name: 'categories' })
    return clone(found)
  }
  return (await http.put<Category>(`/admin/categories/${id}`, input)).data
}

// DELETE /api/admin/categories/{id}   (409 code "in_use" while providers or open requests use it)
export async function deleteCategory(id: string): Promise<void> {
  if (USE_MOCK) {
    await delay(700)
    const index = categories.findIndex((item) => item.id === id)
    if (index === -1) throw new ApiError(404, 'not_found', 'Not found')
    const found = categories[index]!
    if (found.providers > 0 || found.openRequests > 0) throw new ApiError(409, 'in_use', 'In use')
    categories.splice(index, 1)
    logActivity('categories', 'categoryDeleted', found.nameEn, null, null)
    return
  }
  await http.delete(`/admin/categories/${id}`)
}

// PUT /api/admin/categories/order  { ids: string[] }  every category id, in the new order -> Category[]
// Sets service_categories.sort_order (the order on the landing page and in category lists).
// 409 "order_changed" if a category was added or deleted meanwhile: reload and try again.
export async function reorderCategories(ids: string[]): Promise<Category[]> {
  if (USE_MOCK) {
    await delay(500)
    const known = new Set(categories.map((c) => c.id))
    if (ids.length !== known.size || ids.some((id) => !known.has(id))) throw new ApiError(409, 'order_changed', 'Order changed')
    ids.forEach((id, index) => {
      categories.find((c) => c.id === id)!.sortOrder = index + 1
    })
    logActivity('categories', 'categoriesReordered', categories.find((c) => c.id === ids[0])!.nameEn, null, { name: 'categories' })
    return listCategories()
  }
  return (await http.put<Category[]>('/admin/categories/order', { ids })).data
}
