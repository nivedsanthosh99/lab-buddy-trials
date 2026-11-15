import { useQuery } from "@tanstack/react-query";

import { adminApi } from "@/api/admin";

export const usePeople = () => useQuery({ queryKey: ["people"], queryFn: adminApi.people });
export const useGroups = () => useQuery({ queryKey: ["groups"], queryFn: adminApi.groups });
export const useRoles = () => useQuery({ queryKey: ["roles"], queryFn: adminApi.roles });
