import { redirect } from "next/navigation";

// Sales staff use the unified sign-in; it sends the "sales" role to /sales.
export default function SalesLoginRedirect() {
  redirect("/login?redirect=/sales");
}
