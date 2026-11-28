import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
export default function D() { const u = currentUser(); if (!u) redirect("/login"); redirect("/dashboard/" + u.role); }
