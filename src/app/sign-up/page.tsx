import { SignupForm } from "@/components/SignupForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "회원가입 | front-bowling-page",
  description: "일반 사용자 회원가입 페이지",
};

const userFields = [
  { name: "account", label: "아이디", placeholder: "아이디를 입력하세요" },
  { name: "pw", label: "비밀번호", type: "password", placeholder: "비밀번호를 입력하세요" },
  { name: "name", label: "이름", placeholder: "이름을 입력하세요" },
  { name: "nickname", label: "닉네임", placeholder: "닉네임을 입력하세요" },
  { name: "phoneNumber", label: "전화번호", placeholder: "010-1234-5678" },
];

export default function UserSignUpPage() {
  return (
    <SignupForm
      title="회원가입"
      description="필수 정보를 입력해 주세요."
      fields={userFields}
      loginHref="/sign-in"
      loginLabel="로그인"
    />
  );
}
