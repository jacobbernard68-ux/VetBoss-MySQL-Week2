export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Read JSON from a fetch response. A non-JSON body should not crash the page.
export async function readJson(response) {
  try {
    return await response.json()
  } catch (error) {
    return {}
  }
}
