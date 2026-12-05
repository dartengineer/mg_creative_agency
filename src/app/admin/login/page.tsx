import { redirect } from "next/navigation";

// Staff and clients share one sign-in page.
export default function AdminLogin() {
  redirect("/login");
}
