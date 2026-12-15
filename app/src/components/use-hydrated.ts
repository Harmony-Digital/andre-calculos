"use client";
import { useSyncExternalStore } from "react";
const subscribe = () => () => {};
// O HTML inicial ainda não tem os eventos do visualizador nem os campos controlados.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
