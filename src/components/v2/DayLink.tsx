import { Link, useLocation } from 'react-router'
import type { ComponentProps } from 'react'

/**
 * Link that keeps the ?date=YYYY-MM-DD (previous-day) selection in the URL,
 * so moving between the hub, a game and the bhajan page stays on the day
 * being played. Without it a past-day sing-along opens today's bhajan.
 */
export function DayLink({ to, ...rest }: Omit<ComponentProps<typeof Link>, 'to'> & { to: string }) {
  const { search } = useLocation()
  const date = new URLSearchParams(search).get('date')
  return <Link {...rest} to={date ? `${to}?date=${date}` : to} />
}
