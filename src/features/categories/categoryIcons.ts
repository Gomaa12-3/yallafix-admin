// Icons a category can use. Stored by name, so the customer app can draw the same icon.
export const categoryIcons = ['droplet', 'bolt', 'snow', 'hammer', 'brush', 'sparkle', 'tool', 'shield'] as const
export type CategoryIconName = (typeof categoryIcons)[number]

export const categoryIconPaths: Record<CategoryIconName, string[]> = {
  droplet: ['M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11'],
  bolt: ['M13 3L5 14h6l-1 7 8-11h-6z'],
  snow: ['M12 3v18', 'M4.2 7.5l15.6 9', 'M4.2 16.5l15.6-9', 'M9 4l3 2 3-2', 'M9 20l3-2 3 2'],
  hammer: ['M13 7l-9.5 9.5a2.1 2.1 0 0 0 3 3L16 10', 'M14 4l6 6', 'M12 6l4-2 4 4-2 4'],
  brush: ['M4 20c3 0 5-1.5 5-4a3 3 0 0 0-3-3c-2 0-2 3-2 4', 'M9 13l9-9a2 2 0 0 1 3 3l-9 9'],
  sparkle: ['M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', 'M19 3v4', 'M17 5h4'],
  tool: ['M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8z'],
  shield: ['M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z'],
}
