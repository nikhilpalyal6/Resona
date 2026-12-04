import { createContext, useContext } from 'react'

export const LenisContext = createContext({
  scrollToTop: () => {},
  scrollToProgress: () => {},
  refreshTriggers: () => {},
})

export function useLenisScroll() {
  return useContext(LenisContext)
}
