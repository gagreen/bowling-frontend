import { LoginForm } from "@/components/LoginForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "로그인 | front-bowling-page",
  description: "일반 사용자 로그인 페이지",
};

export default function SignInPage() {
  return (
    <LoginForm
      title="로그인"
      signupHref="/sign-up"
      signupLabel="회원가입"
    />
  );
}
