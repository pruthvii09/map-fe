"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import authApi, { SignUpPayload, SignInPayload } from "../api/auth";

const AUTH_QUERY_KEY = ["auth", "me"];

// Hydration-safe hook to check if we're on the client
const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,  // Client snapshot
    () => false  // Server snapshot
  );
}

export function useSignUp() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SignUpPayload) => authApi.signUp(payload),
    onSuccess: (data) => {
      localStorage.setItem("token", data.token);
      queryClient.setQueryData(AUTH_QUERY_KEY, { user: data.user });
      router.push("/");
    },
  });
}

export function useSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SignInPayload) => authApi.signIn(payload),
    onSuccess: (data) => {
      localStorage.setItem("token", data.token);
      queryClient.setQueryData(AUTH_QUERY_KEY, { user: data.user });
      router.push("/");
    },
  });
}

export function useCurrentUser() {
  const isClient = useIsClient();
  
  // Only check localStorage on the client after hydration
  const hasToken = isClient && !!localStorage.getItem("token");
  
  const query = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => authApi.getMe(),
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: hasToken,
  });

  // Return consistent loading state during SSR and initial hydration
  return {
    ...query,
    isLoading: !isClient || (hasToken && query.isLoading),
  };
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return () => {
    localStorage.removeItem("token");
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
    queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    router.push("/login");
  };
}

