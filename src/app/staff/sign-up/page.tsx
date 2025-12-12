import { StaffSignupForm } from "@/components/StaffSignupForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "직원 회원가입 | front-bowling-page",
  description: "직원 회원가입 페이지",
};

const staffFields = [
  { name: "account", label: "아이디", placeholder: "직원 아이디" },
  { name: "pw", label: "비밀번호", type: "password", placeholder: "비밀번호" },
  { name: "name", label: "이름", placeholder: "이름" },
  { name: "phoneNumber", label: "전화번호", placeholder: "010-1234-5678" },
];

export default function StaffSignUpPage() {
  return (
    <StaffSignupForm
      title="직원 회원가입"
      description="센터를 선택하여 계정을 생성하세요."
      fields={staffFields}
    />
  );
}
