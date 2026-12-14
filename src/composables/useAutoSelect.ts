import { watch, type Ref } from 'vue'
import { useMediaQuery } from './useMediaQuery'

// On big screens the list and the details sit side by side. Instead of an empty
// "Pick an item" panel, open the first item in the list (the one that waited longest).
// On phones nothing is opened: the list comes first and the admin picks.
// Same breakpoint as SplitView.
export function useAutoSelect(visibleIds: Ref<string[]>, selectedId: Ref<string | null>, select: (id: string) => void) {
  const wide = useMediaQuery('(min-width: 1024px)')
  watch(
    [visibleIds, selectedId, wide],
    () => {
      if (!wide.value || selectedId.value) return
      const first = visibleIds.value[0]
      if (first) select(first)
    },
    { immediate: true },
  )
}
