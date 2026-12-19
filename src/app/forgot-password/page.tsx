import { Suspense } from "react";
import CustomerAuthForm from "@/components/auth/customer-auth-form";

export default function ForgotPasswordPage() {
  return <Suspense><CustomerAuthForm mode="forgot" /></Suspense>;
}
