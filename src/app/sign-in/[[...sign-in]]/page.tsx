import { Suspense } from "react";
import CustomerAuthForm from "@/components/auth/customer-auth-form";

export default function SignInPage() {
  return <Suspense><CustomerAuthForm mode="login" /></Suspense>;
}
