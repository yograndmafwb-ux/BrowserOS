import type { ToolContext } from '../framework'
import type { ToolResponse } from '../response'

export function guardNewtabOrigin(
  ctx: ToolContext,
  pageId: number,
  action: string,
  response: ToolResponse,
): boolean {
  if (
    ctx.session?.origin === 'newtab' &&
    ctx.session.originPageId !== undefined &&
    pageId === ctx.session.originPageId
  ) {
    response.error(
      `Cannot ${action} the origin tab in new-tab mode — this would destroy the chat UI.${action === 'navigate' ? ' Use `new_page` to open a background tab instead.' : ''}`,
    )
    return true
  }
  return false
}
