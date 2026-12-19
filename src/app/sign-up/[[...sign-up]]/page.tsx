import { Suspense } from "react";
import CustomerAuthForm from "@/components/auth/customer-auth-form";

export default function SignUpPage() {
  return <Suspense><CustomerAuthForm mode="register" /></Suspense>;
}
