import { useEffect, useState } from "react";

/** The width below which the app uses its phone layout (the same point where the navigation moves to the bottom). */
const PHONE = "(max-width: 719px)";

const query = () => (typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(PHONE) : null);

/** Whether the window is phone-sized, following changes. Without `matchMedia` (tests) it is not. */
export function usePhone(): boolean {
  const [phone, setPhone] = useState(() => !!query()?.matches);
  useEffect(() => {
    const list = query();
    if (!list?.addEventListener) return;
    const on = () => setPhone(list.matches);
    list.addEventListener("change", on);
    return () => list.removeEventListener("change", on);
  }, []);
  return phone;
}
