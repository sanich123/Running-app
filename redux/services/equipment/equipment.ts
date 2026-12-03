import { Methods, Routes, Tags } from '@R/runich-api/const';
import { createSearchParams } from '@R/runich-api/create-search-params';
import { runichApi } from '@R/runich-api/runich-api';
import type {
  EquipmentActivitiesResponse,
  EquipmentResponse,
  SaveEquipmentRequest,
  UpdateEquipmentRequest,
} from './types';

export const equipmentApi = runichApi.injectEndpoints({
  overrideExisting: true,
  endpoints: ({ query, mutation, infiniteQuery }) => ({
    getEquipment: query<EquipmentResponse[], void>({
      query: () => `/${Routes.equipment}`,
      providesTags: [{ type: Tags.equipment, id: 'LIST' }],
    }),
    getEquipmentById: query<EquipmentResponse, string>({
      query: (id) => `/${Routes.equipment}/${id}`,
      providesTags: (result, error, id) => [{ type: Tags.equipment, id }],
    }),
    getEquipmentActivities: infiniteQuery<EquipmentActivitiesResponse, string, string>({
      infiniteQueryOptions: {
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      },
      query: ({ queryArg: id, pageParam }) =>
        `/${Routes.equipment}/${id}/activities${createSearchParams({ take: 20, cursor: pageParam || undefined })}`,
      providesTags: (result, error, id) => [{ type: Tags.equipment, id }],
    }),
    createEquipment: mutation<EquipmentResponse, SaveEquipmentRequest>({
      query: (body) => ({ url: `/${Routes.equipment}`, method: Methods.post, body }),
      invalidatesTags: [{ type: Tags.equipment, id: 'LIST' }],
    }),
    updateEquipment: mutation<EquipmentResponse, { id: string; body: UpdateEquipmentRequest }>({
      query: ({ id, body }) => ({ url: `/${Routes.equipment}/${id}`, method: Methods.patch, body }),
      invalidatesTags: (result, error, { id }) => [
        { type: Tags.equipment, id },
        { type: Tags.equipment, id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetEquipmentQuery,
  useGetEquipmentByIdQuery,
  useGetEquipmentActivitiesInfiniteQuery,
  useCreateEquipmentMutation,
  useUpdateEquipmentMutation,
} = equipmentApi;
