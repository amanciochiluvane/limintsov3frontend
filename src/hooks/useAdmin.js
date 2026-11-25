import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminService from '../services/adminService';

export const useAdminLogin = () => {
  return useMutation({
    mutationFn: adminService.adminLogin,
  });
};

export const useAdminUser = () => {
  return useQuery({
    queryKey: ['adminUser'],
    queryFn: adminService.getAdminUser,
    staleTime: 1000 * 60 * 10, 
    retry: 1,
    refetchOnWindowFocus: false,
  });
};

export const useTabelas = () => {
  return useQuery({
    queryKey: ['tabelas'],
    queryFn: adminService.getTabelas,
  });
};

export const useImpersonateUser = () => {
  return useMutation({
    mutationFn: adminService.impersonateUser,
  });
};

export const useUpdatePacote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, pacote_id }) => adminService.updatePacote(id, pacote_id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eventos'] });
      queryClient.invalidateQueries({ queryKey: ['evento']});
      queryClient.invalidateQueries({ queryKey: ['adminEventos']});
    },
  });
};

export const useToggleFeature = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, feature, enabled }) => adminService.toggleFeature(id, feature, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminEventos'] });
    },
  });
};

export const useAllEventos = () => {
  return useQuery({
    queryKey: ['adminEventos'],
    queryFn: adminService.getAllEventos,
  });
};

export const useUsersCount = () => {
  return useQuery({
    queryKey: ['usersCount'],
    queryFn: adminService.getUsersCount,
  });
};

export const useSitesCount = () => {
  return useQuery({
    queryKey: ['sitesCount'],
    queryFn: adminService.getSitesCount,
  });
};

export const useManagers = () => {
  return useQuery({
    queryKey: ['managers'],
    queryFn: adminService.getManagers,
  });
};

export const useDeleteEventAndUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminService.deleteEventAndUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminEventos'] });
    },
  });
};

export const useApproveUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminService.approveUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usersNotApproved'] });
    },
  });
};

export const useUsersNotApproved = () => {
  return useQuery({
    queryKey: ['usersNotApproved'],
    queryFn: adminService.getUsersNotApproved,
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminService.deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usersNotApproved'] });
    },
  });
};

export const useTemplates = () => {
  return useQuery({
    queryKey: ['templates'],
    queryFn: adminService.getTemplates,
  });
};

export default {
  useAdminLogin,
  useTabelas,
  useImpersonateUser,
  useUpdatePacote,
  useToggleFeature,
  useAllEventos,
  useUsersCount,
  useSitesCount,
  useManagers,
  useDeleteEventAndUser,
  useApproveUser,
  useUsersNotApproved,
  useDeleteUser,
  useTemplates,
};