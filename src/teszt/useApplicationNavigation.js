import { useEffect, useRef } from "react";

const stateKey = "kaoszApplicationNavigation";

export function useApplicationNavigation({ snapshot, restore, confirmLeaving }) {
  const existing = window.history.state?.[stateKey];
  const session = useRef(existing?.session ?? null);
  const position = useRef(existing?.position ?? 0);
  const pending = useRef(false);
  const approved = useRef(false);
  const memory = useRef(new Map());
  const current = useRef(existing ?? null);
  const latest = useRef(null);
  const ready = useRef(false);

  function write(route, method) {
    window.history[method]({ ...window.history.state, [stateKey]: route }, "");
    current.current = route;
  }

  useEffect(() => {
    latest.current = { snapshot, restore, confirmLeaving };
    if (ready.current && current.current && !pending.current) write({ ...current.current, snapshot }, "replaceState");
  });

  useEffect(() => {
    if (!ready.current) {
      if (current.current) latest.current.restore(current.current.snapshot);
      else {
        session.current = crypto.randomUUID();
        write({ session: session.current, position: 0, id: 0, snapshot: latest.current.snapshot }, "replaceState");
      }
      ready.current = true;
    }

    function onPop(event) {
      const route = event.state?.[stateKey];
      if (route?.session !== session.current) return;
      const previous = position.current;
      if (route.position === previous) {
        pending.current = false;
        return;
      }
      const allowed = approved.current || latest.current.confirmLeaving();
      approved.current = false;
      if (!allowed) {
        pending.current = true;
        window.history.go(previous - route.position);
        return;
      }
      pending.current = false;
      current.current = route;
      position.current = route.position;
      latest.current.restore(route.snapshot);
    }

    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function push(destination, { skipConfirmation = false } = {}) {
    if (pending.current || (!skipConfirmation && !confirmLeaving())) return false;
    position.current += 1;
    write({
      session: session.current, position: position.current, id: crypto.randomUUID(), snapshot: destination,
    }, "pushState");
    restore(destination);
    return true;
  }

  function back() {
    if (pending.current || position.current === 0) return;
    pending.current = true;
    window.history.back();
  }

  function home() {
    if (pending.current || position.current === 0 || !confirmLeaving()) return;
    pending.current = true;
    approved.current = true;
    window.history.go(-position.current);
  }

  const id = current.current?.id ?? 0;
  if (!memory.current.has(id)) {
    let stored = {};
    try { stored = JSON.parse(sessionStorage.getItem(`kaosz:view:${id}`)) ?? {}; } catch { /* Session storage is optional. */ }
    memory.current.set(id, stored);
  }
  const viewMemory = memory.current.get(id);
  function saveView() {
    try { sessionStorage.setItem(`kaosz:view:${id}`, JSON.stringify(viewMemory)); } catch { /* In-memory state remains available. */ }
  }
  return { push, back, home, viewMemory, saveView, viewId: id };
}

export function rememberViewValue(memory, key, setValue) {
  return value => {
    if (memory) memory[key] = value;
    setValue(value);
  };
}
