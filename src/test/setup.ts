// Runs before every test file.
import { afterEach } from 'vitest'

// Each test starts logged out, in English, with empty storage
afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  document.body.innerHTML = ''
})
