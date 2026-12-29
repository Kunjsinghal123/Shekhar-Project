import { api } from "../../lib/api-client"
import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  keepPreviousData,
  type UseQueryOptions,
  type UseMutationOptions,
  type InfiniteData,
  type QueryKey,
} from "@tanstack/react-query"
import { useCallback, useMemo, useState } from "react"

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */

export interface BaseRecord {
  id: number | string
  createdAt?: string
  updatedAt?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    perPage: number
    lastPage: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

export interface ApiResponse<T> {
  data: T
  message?: string
  status?: number
}

export interface ListParams {
  page?: number
  perPage?: number
  sortBy?: string
  sortDir?: "asc" | "desc"
  search?: string
  filters?: Record<string, string | number | boolean | null>
}

export interface CrudModuleOptions<T extends BaseRecord> {
  /** Default staleTime in ms (default: 30s) */
  staleTime?: number
  /** Default gcTime in ms (default: 5min) */
  gcTime?: number
  /** Enable optimistic updates on mutations (default: true) */
  optimistic?: boolean
  /** Custom error handler */
  onError?: (err: unknown, context: string) => void
  /** Transform list response */
  transformList?: (items: any[]) => T[]
  /** Transform single item response */
  transformItem?: (item: any) => T
  /** Default list params */
  defaultParams?: ListParams
}

export type SortDir = "asc" | "desc"

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */

function buildQueryString(params?: ListParams): string {
  if (!params) return ""
  const entries: [string, string][] = []

  if (params.page    !== undefined) entries.push(["page",    String(params.page)])
  if (params.perPage !== undefined) entries.push(["perPage", String(params.perPage)])
  if (params.sortBy)                entries.push(["sortBy",  params.sortBy])
  if (params.sortDir)               entries.push(["sortDir", params.sortDir])
  if (params.search)                entries.push(["search",  params.search])

  if (params.filters) {
    for (const [key, val] of Object.entries(params.filters)) {
      if (val !== null && val !== undefined && val !== "") {
        entries.push([`filter[${key}]`, String(val)])
      }
    }
  }

  if (!entries.length) return ""
  return "?" + new URLSearchParams(entries).toString()
}

function mergeParams(base?: ListParams, override?: ListParams): ListParams {
  return { ...base, ...override, filters: { ...base?.filters, ...override?.filters } }
}

/* ─────────────────────────────────────────────
   FACTORY
───────────────────────────────────────────── */

export function createCrudModule<T extends BaseRecord>(
  resource: string,
  moduleOptions: CrudModuleOptions<T> = {}
) {
  const {
    staleTime    = 30_000,
    gcTime       = 5 * 60_000,
    optimistic   = true,
    onError,
    transformList = (items: any[]) => items as T[],
    transformItem = (item: any)    => item as T,
    defaultParams,
  } = moduleOptions

  /* ─────────────────────────────────────────
     QUERY KEY FACTORY
  ───────────────────────────────────────── */
  const keys = {
    all:        ()                   => [resource]                              as const,
    lists:      ()                   => [resource, "list"]                      as const,
    list:       (params?: ListParams) => [resource, "list", params ?? {}]       as const,
    infinites:  ()                   => [resource, "infinite"]                  as const,
    infinite:   (params?: ListParams) => [resource, "infinite", params ?? {}]   as const,
    details:    ()                   => [resource, "detail"]                    as const,
    detail:     (id: number | string) => [resource, "detail", id]               as const,
  }

  /* ─────────────────────────────────────────
     API LAYER
  ───────────────────────────────────────── */
  const apiLayer = {

    list: async (params?: ListParams): Promise<T[]> => {
      const merged = mergeParams(defaultParams, params)
      const qs = buildQueryString(merged)
      const res = await api.get<ApiResponse<T[]>>(`/${resource}${qs}`)
      const raw = (res.data as any)?.data ?? res.data ?? []
      return transformList(Array.isArray(raw) ? raw : [raw])
    },

    listPaginated: async (params?: ListParams): Promise<PaginatedResponse<T>> => {
      const merged = mergeParams(defaultParams, params)
      const qs = buildQueryString(merged)
      const res = await api.get<any>(`/${resource}${qs}`)
      const d = res.data
      const items = transformList(d?.data ?? [])
      return {
        data: items,
        meta: d?.meta ?? {
          total: items.length, page: 1, perPage: items.length,
          lastPage: 1, hasNextPage: false, hasPrevPage: false,
        },
      }
    },

    getById: async (id: number | string): Promise<T> => {
      const res = await api.get<ApiResponse<T>>(`/${resource}/${id}`)
      return transformItem((res.data as any)?.data ?? res.data)
    },

    create: async (data: Partial<Omit<T, "id" | "createdAt" | "updatedAt">>): Promise<T> => {
      const res = await api.post<ApiResponse<T>>(`/${resource}`, data)
      return transformItem((res.data as any)?.data ?? res.data)
    },

    update: async (id: number | string, data: Partial<T>): Promise<T> => {
      const res = await api.patch<ApiResponse<T>>(`/${resource}/${id}`, data)
      return transformItem((res.data as any)?.data ?? res.data)
    },

    replace: async (id: number | string, data: Omit<T, "id">): Promise<T> => {
      const res = await api.put<ApiResponse<T>>(`/${resource}/${id}`, data)
      return transformItem((res.data as any)?.data ?? res.data)
    },

    remove: async (id: number | string): Promise<void> => {
      await api.delete(`/${resource}/${id}`)
    },

    bulkCreate: async (items: Partial<T>[]): Promise<T[]> => {
      const res = await api.post<ApiResponse<T[]>>(`/${resource}/bulk`, { items })
      return transformList((res.data as any)?.data ?? [])
    },

    bulkUpdate: async (updates: { id: number | string; data: Partial<T> }[]): Promise<T[]> => {
      const res = await api.patch<ApiResponse<T[]>>(`/${resource}/bulk`, { updates })
      return transformList((res.data as any)?.data ?? [])
    },

    bulkDelete: async (ids: (number | string)[]): Promise<void> => {
      await api.delete(`/${resource}/bulk`, { data: { ids } })
    },

  }

  /* ─────────────────────────────────────────
     HOOKS
  ───────────────────────────────────────── */
  const hooks = {

    /* ── LIST ── */
    useList: (
      params?: ListParams,
      options?: Partial<UseQueryOptions<T[]>>
    ) =>
      useQuery<T[]>({
        queryKey: keys.list(params),
        queryFn:  () => apiLayer.list(params),
        staleTime,
        gcTime,
        placeholderData: keepPreviousData,
        ...options,
      }),

    /* ── PAGINATED LIST ── */
    usePaginatedList: (
      params?: ListParams,
      options?: Partial<UseQueryOptions<PaginatedResponse<T>>>
    ) =>
      useQuery<PaginatedResponse<T>>({
        queryKey: keys.list(params),
        queryFn:  () => apiLayer.listPaginated(params),
        staleTime,
        gcTime,
        placeholderData: keepPreviousData,
        ...options,
      }),

    /* ── INFINITE SCROLL ── */
    useInfiniteList: (params?: Omit<ListParams, "page">) =>
      useInfiniteQuery<PaginatedResponse<T>, Error, InfiniteData<PaginatedResponse<T>>, QueryKey, number>({
        queryKey:          keys.infinite(params),
        queryFn:           ({ pageParam }) => apiLayer.listPaginated({ ...params, page: pageParam }),
        initialPageParam:  1,
        getNextPageParam:  (last) => last.meta.hasNextPage ? last.meta.page + 1 : undefined,
        getPreviousPageParam: (first) => first.meta.hasPrevPage ? first.meta.page - 1 : undefined,
        staleTime,
        gcTime,
      }),

    /* ── GET BY ID ── */
    useById: (
      id: number | string | null | undefined,
      options?: Partial<UseQueryOptions<T>>
    ) =>
      useQuery<T>({
        queryKey: keys.detail(id!),
        queryFn:  () => apiLayer.getById(id!),
        enabled:  id !== null && id !== undefined,
        staleTime,
        gcTime,
        ...options,
      }),

    /* ── CREATE ── */
    useCreate: (
      options?: UseMutationOptions<T, unknown, Partial<T>>
    ) => {
      const qc = useQueryClient()
      return useMutation<T, unknown, Partial<T>>({
        mutationFn: (data) => apiLayer.create(data),

        onMutate: optimistic ? async (newItem) => {
          await qc.cancelQueries({ queryKey: keys.lists() })
          const snapshots = qc.getQueriesData<T[]>({ queryKey: keys.lists() })
          qc.setQueriesData<T[]>({ queryKey: keys.lists() }, (old) =>
            old ? [...old, { id: `temp-${Date.now()}`, ...newItem } as unknown as T] : old
          )
          return { snapshots }
        } : undefined,

        onError: (err, _vars, ctx: any) => {
          if (optimistic && ctx?.snapshots) {
            ctx.snapshots.forEach(([qKey, snap]: [QueryKey, T[]]) =>
              qc.setQueryData(qKey, snap)
            )
          }
          onError?.(err, `${resource}.create`)
        },

        onSettled: () => {
          qc.invalidateQueries({ queryKey: keys.lists() })
        },

        ...options,
      })
    },

    /* ── UPDATE ── */
    useUpdate: (
      options?: UseMutationOptions<T, unknown, { id: number | string; data: Partial<T> }>
    ) => {
      const qc = useQueryClient()
      return useMutation<T, unknown, { id: number | string; data: Partial<T> }>({
        mutationFn: ({ id, data }) => apiLayer.update(id, data),

        onMutate: optimistic ? async ({ id, data }) => {
          await qc.cancelQueries({ queryKey: keys.detail(id) })
          await qc.cancelQueries({ queryKey: keys.lists() })
          const prevItem = qc.getQueryData<T>(keys.detail(id))
          const snapshots = qc.getQueriesData<T[]>({ queryKey: keys.lists() })

          // optimistically patch detail
          if (prevItem) {
            qc.setQueryData<T>(keys.detail(id), { ...prevItem, ...data })
          }
          // optimistically patch lists
          qc.setQueriesData<T[]>({ queryKey: keys.lists() }, (old) =>
            old?.map(item => item.id === id ? { ...item, ...data } : item)
          )
          return { prevItem, snapshots }
        } : undefined,

        onError: (err, { id }, ctx: any) => {
          if (optimistic) {
            if (ctx?.prevItem) qc.setQueryData(keys.detail(id), ctx.prevItem)
            ctx?.snapshots?.forEach(([qKey, snap]: [QueryKey, T[]]) =>
              qc.setQueryData(qKey, snap)
            )
          }
          onError?.(err, `${resource}.update`)
        },

        onSettled: (_data, _err, { id }) => {
          qc.invalidateQueries({ queryKey: keys.detail(id) })
          qc.invalidateQueries({ queryKey: keys.lists() })
        },

        ...options,
      })
    },

    /* ── REPLACE (PUT) ── */
    useReplace: (
      options?: UseMutationOptions<T, unknown, { id: number | string; data: Omit<T, "id"> }>
    ) => {
      const qc = useQueryClient()
      return useMutation<T, unknown, { id: number | string; data: Omit<T, "id"> }>({
        mutationFn: ({ id, data }) => apiLayer.replace(id, data),
        onSuccess: (_data, { id }) => {
          qc.invalidateQueries({ queryKey: keys.detail(id) })
          qc.invalidateQueries({ queryKey: keys.lists() })
        },
        onError: (err) => onError?.(err, `${resource}.replace`),
        ...options,
      })
    },

    /* ── DELETE ── */
    useDelete: (
      options?: UseMutationOptions<void, unknown, number | string>
    ) => {
      const qc = useQueryClient()
      return useMutation<void, unknown, number | string>({
        mutationFn: (id) => apiLayer.remove(id),

        onMutate: optimistic ? async (id) => {
          await qc.cancelQueries({ queryKey: keys.lists() })
          const snapshots = qc.getQueriesData<T[]>({ queryKey: keys.lists() })
          qc.setQueriesData<T[]>({ queryKey: keys.lists() }, (old) =>
            old?.filter(item => item.id !== id)
          )
          qc.removeQueries({ queryKey: keys.detail(id) })
          return { snapshots }
        } : undefined,

        onError: (err, _id, ctx: any) => {
          if (optimistic && ctx?.snapshots) {
            ctx.snapshots.forEach(([qKey, snap]: [QueryKey, T[]]) =>
              qc.setQueryData(qKey, snap)
            )
          }
          onError?.(err, `${resource}.delete`)
        },

        onSettled: () => {
          qc.invalidateQueries({ queryKey: keys.lists() })
        },

        ...options,
      })
    },

    /* ── BULK CREATE ── */
    useBulkCreate: (
      options?: UseMutationOptions<T[], unknown, Partial<T>[]>
    ) => {
      const qc = useQueryClient()
      return useMutation<T[], unknown, Partial<T>[]>({
        mutationFn: apiLayer.bulkCreate,
        onSuccess: () => qc.invalidateQueries({ queryKey: keys.lists() }),
        onError: (err) => onError?.(err, `${resource}.bulkCreate`),
        ...options,
      })
    },

    /* ── BULK UPDATE ── */
    useBulkUpdate: (
      options?: UseMutationOptions<T[], unknown, { id: number | string; data: Partial<T> }[]>
    ) => {
      const qc = useQueryClient()
      return useMutation<T[], unknown, { id: number | string; data: Partial<T> }[]>({
        mutationFn: apiLayer.bulkUpdate,
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: keys.lists() })
          qc.invalidateQueries({ queryKey: keys.details() })
        },
        onError: (err) => onError?.(err, `${resource}.bulkUpdate`),
        ...options,
      })
    },

    /* ── BULK DELETE ── */
    useBulkDelete: (
      options?: UseMutationOptions<void, unknown, (number | string)[]>
    ) => {
      const qc = useQueryClient()
      return useMutation<void, unknown, (number | string)[]>({
        mutationFn: apiLayer.bulkDelete,
        onMutate: optimistic ? async (ids) => {
          await qc.cancelQueries({ queryKey: keys.lists() })
          const snapshots = qc.getQueriesData<T[]>({ queryKey: keys.lists() })
          qc.setQueriesData<T[]>({ queryKey: keys.lists() }, (old) =>
            old?.filter(item => !ids.includes(item.id))
          )
          return { snapshots }
        } : undefined,
        onError: (err, _ids, ctx: any) => {
          ctx?.snapshots?.forEach(([qKey, snap]: [QueryKey, T[]]) =>
            qc.setQueryData(qKey, snap)
          )
          onError?.(err, `${resource}.bulkDelete`)
        },
        onSettled: () => qc.invalidateQueries({ queryKey: keys.lists() }),
        ...options,
      })
    },

    /* ── PREFETCH ── */
    usePrefetch: () => {
      const qc = useQueryClient()
      return {
        prefetchList:  (params?: ListParams) =>
          qc.prefetchQuery({ queryKey: keys.list(params), queryFn: () => apiLayer.list(params), staleTime }),
        prefetchById:  (id: number | string) =>
          qc.prefetchQuery({ queryKey: keys.detail(id), queryFn: () => apiLayer.getById(id), staleTime }),
      }
    },

    /* ── INVALIDATE ── */
    useInvalidate: () => {
      const qc = useQueryClient()
      return {
        invalidateAll:    () => qc.invalidateQueries({ queryKey: keys.all() }),
        invalidateLists:  () => qc.invalidateQueries({ queryKey: keys.lists() }),
        invalidateById:   (id: number | string) => qc.invalidateQueries({ queryKey: keys.detail(id) }),
      }
    },

    /* ── COMPOUND: list + table state ── */
    useTable: (initialParams?: ListParams) => {
      const [params, setParams] = useState<ListParams>({
        page: 1, perPage: 20, sortDir: "asc",
        ...defaultParams, ...initialParams,
      })

      const query = hooks.usePaginatedList(params)

      const setPage    = useCallback((page: number) => setParams(p => ({ ...p, page })), [])
      const setSearch  = useCallback((search: string) => setParams(p => ({ ...p, search, page: 1 })), [])
      const setPerPage = useCallback((perPage: number) => setParams(p => ({ ...p, perPage, page: 1 })), [])
      const setFilter  = useCallback((key: string, value: any) =>
        setParams(p => ({ ...p, filters: { ...p.filters, [key]: value }, page: 1 })), [])
      const clearFilters = useCallback(() =>
        setParams(p => ({ ...p, filters: {}, search: "", page: 1 })), [])
      const setSort    = useCallback((sortBy: string, sortDir: SortDir = "asc") =>
        setParams(p => ({ ...p, sortBy, sortDir, page: 1 })), [])

      const activeFilterCount = useMemo(
        () => Object.values(params.filters ?? {}).filter(v => v !== null && v !== undefined && v !== "").length,
        [params.filters]
      )

      return {
        ...query,
        params, setParams,
        setPage, setSearch, setPerPage,
        setFilter, clearFilters, setSort,
        activeFilterCount,
        isFiltered: activeFilterCount > 0 || !!params.search,
      }
    },

  }

  /* ─────────────────────────────────────────
     RETURN
  ───────────────────────────────────────── */
  return {
    /** Direct API calls (no React) */
    api:  apiLayer,
    /** React Query hooks */
    hooks,
    /** Query key factory */
    keys,
    /** Resource name */
    resource,
  }
}
