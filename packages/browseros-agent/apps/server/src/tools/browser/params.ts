import { z } from 'zod'

export const pageParam = z.number().describe('Page ID (from list_pages)')

export const elementParam = z
  .number()
  .describe('Element ID from snapshot (the number in [N])')

export const pageInfoSchema = z.object({
  pageId: z.number(),
  targetId: z.string(),
  tabId: z.number(),
  url: z.string(),
  title: z.string(),
  isActive: z.boolean(),
  isLoading: z.boolean(),
  loadProgress: z.number(),
  isPinned: z.boolean(),
  isHidden: z.boolean(),
  windowId: z.number().optional(),
  index: z.number().optional(),
  groupId: z.string().optional(),
})
