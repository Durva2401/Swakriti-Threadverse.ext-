"use client";

type Listener = () => void;
const listeners = new Set<Listener>();

export function onDataChange(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitDataChange() {
  listeners.forEach((fn) => fn());
}
