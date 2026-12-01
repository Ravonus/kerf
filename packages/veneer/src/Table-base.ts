// Per-instance table state and column access.
import { DEV, derived, state, untrack, type State } from '@kerf-js/core'
import { uid } from '@kerf-js/veneer-core'
import type { Column, TableProps, TableSort } from './Table-types'

const CARDS_BELOW = 480
const isState = (r: object | null | undefined): r is State<unknown> =>
  r != null && !Array.isArray(r) && 'value' in r

/** Initialize the table's per-instance state. */
export function tableBase<T>(input: TableProps<T>) {
  const rowKey = () => (input.rowKey === undefined ? 'id' : input.rowKey)
  const id = uid('tbl')
  const level = untrack(() => (input.heading === undefined ? 2 : input.heading))
  const cols = derived(() => input.columns)
  const keyOf = (r: T) =>
    String(
      typeof rowKey() === 'function'
        ? (rowKey() as (row: T) => string)(r)
        : (r as Record<string, unknown>)[rowKey() as string],
    )
  const read = (c: Column<T>, r: T) => (c.value ? c.value(r) : (r as Record<string, unknown>)[c.id])
  const named = derived(() => cols.value.find((c) => c.rowHeader) ?? cols.value[0])
  let warnedTitle = false
  // A row's name in labels ("Details for …"): the row-header column's text, else the row key, never "[object Object]".
  const title = (r: T) => {
    const v = read(named.value!, r)
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean') {
      return String(v)
    }
    if (DEV && v != null && !warnedTitle) {
      warnedTitle = true
      console.warn(
        `[veneer] Table: the row's name column "${named.value!.id}" reads a ${typeof v}; give it a value() that returns text. Labels use the row key meanwhile.`,
      )
    }
    return keyOf(r)
  }

  const typed = untrack(() => input.query) ?? state('')
  const order = untrack(() => input.sort) ?? state<TableSort | undefined>(undefined)
  const given = untrack(() => input.selection)
  const sel = given ? (given === true ? state<Record<string, boolean>>({}) : given) : undefined
  const open = state<Record<string, boolean>>({})
  const startHidden = untrack(() => input.hiddenColumns)
  const hidden: State<readonly string[]> = isState(startHidden)
    ? startHidden
    : state<readonly string[]>(startHidden ?? [])
  const at = state(0)
  const sheet = state<{ row: T; from: HTMLElement } | undefined>(undefined)
  const picking = state(false)
  // the panel is built on first open and kept, so a closed table carries none of its checkboxes
  const picked = state(false)
  const width = state<number | undefined>(undefined)
  const shape = derived(() =>
    (input.phone === undefined ? 'cards' : input.phone) === 'cards' &&
    (width.value ?? 0) >= CARDS_BELOW
      ? 'columns'
      : input.phone === undefined
        ? 'cards'
        : input.phone,
  )

  return [
    id,
    level,
    cols,
    keyOf,
    read,
    title,
    typed,
    order,
    sel,
    open,
    hidden,
    at,
    sheet,
    picking,
    picked,
    width,
    shape,
  ] as const
}

/**
 * `data-contain` for the table's root. Cards and priority columns go by the table's own width, so it is the
 * container they ask (table.css). Decided once, not with `data-phone`: a container that came and went with its own
 * width would chase itself.
 */
/**
 * Where a fold earns its expander (expand-cell CSS reads it): the table width below which a priority column hides,
 * 1000 with a priority-3 column, 760 with only priority 2. None when `expand` adds its own content: then always.
 */
export const foldWidth = (input: {
  expand?: unknown
  columns: readonly { priority?: 2 | 3 | undefined }[]
}) =>
  untrack(() =>
    input.expand !== undefined
      ? undefined
      : input.columns.some((c) => c.priority === 3)
        ? '1000'
        : input.columns.some((c) => c.priority === 2)
          ? '760'
          : undefined,
  )

/** Present when phone cards hide a column (`card: 'hide'`), so a card's fold still has something to show. */
export const foldsCards = (input: { columns: readonly { card?: string | undefined }[] }) =>
  untrack(() => input.columns.some((c) => c.card === 'hide')) ? '' : undefined

export const contained = (input: {
  phone?: 'cards' | 'columns' | undefined
  columns: readonly { priority?: 2 | 3 | undefined }[]
}) =>
  untrack(() => input.phone !== 'columns' || input.columns.some((c) => c.priority)) ? '' : undefined
