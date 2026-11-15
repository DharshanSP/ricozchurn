import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AppUser, UserRole, UserStatus } from "@/types/user";
import {
  createUser,
  getUsers,
  toggleUserStatus,
  updateUser,
  type CreateUserInput,
  type UserQuery,
} from "@/services/api/users";
import { toasts } from "@/lib/toast";

export const userKeys = {
  all: ["users"] as const,
  list: (query: UserQuery) => ["users", "list", query] as const,
};

export function useUsers(query: UserQuery = {}) {
  return useQuery({
    queryKey: userKeys.list(query),
    queryFn: () => getUsers(query),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toasts.demoSaved(
        user.status === "invited"
          ? `Invitation prepared for ${user.email} in the demo store.`
          : `${user.name} added to the demo store.`
      );
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: string;
      patch: Partial<Pick<AppUser, "role" | "status" | "team" | "name">>;
    }) => updateUser(input.id, input.patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toasts.demoSaved("User updated in the demo store.");
    },
  });
}

export function useToggleUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => toggleUserStatus(id),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toasts.demoSaved(
        `${user.name} is now ${user.status === "active" ? "active" : "inactive"}.`
      );
    },
  });
}

export type { UserRole, UserStatus };
