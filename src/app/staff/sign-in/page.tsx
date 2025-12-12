import { StaffLoginForm } from "@/components/StaffLoginForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "직원 로그인 | front-bowling-page",
  description: "직원 로그인 페이지",
};

export default function StaffSignInPage() {
  return (
    <StaffLoginForm
      title="직원 로그인"
      accountPlaceholder="직원 아이디"
      signupHref="/staff/sign-up"
      signupLabel="회원가입"
    />
  );
}
