"use client";
import { usePathname } from "next/navigation";

// Renders its children everywhere except the owner area (/admin).
export default function PublicOnly({ children }) {
  const path = usePathname() || "";
  if (path === "/admin" || path.startsWith("/admin/")) return null;
  return children;
}
