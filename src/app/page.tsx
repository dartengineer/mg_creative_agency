import { redirect } from "next/navigation";

// The full agency home page comes later; for now the site opens on Careers.
export default function Home() {
  redirect("/careers");
}
