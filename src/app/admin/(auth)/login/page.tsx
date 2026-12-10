import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Image src="/images/logo.png" alt="Vedyana" width={947} height={275} className="mx-auto h-9 w-auto" priority />
        <div className="a-card mt-6 p-6">
          <h1 className="font-sans text-lg font-bold">Admin sign in</h1>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
