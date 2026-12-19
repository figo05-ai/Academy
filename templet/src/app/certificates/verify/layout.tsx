import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "الاستعلام عن شهادة",
  description:
    "الاستعلام الرسمي عن صحة واعتماد شهادات المكتب الفني لأعمال اللآندسكيب باستخدام رقم الشهادة أو رمز التحقق.",
  path: "/certificates/verify",
  keywords: [
    "التحقق من الشهادة",
    "الاستعلام عن شهادة",
    "Certificate Verification",
    "Landscape Technical Office Certificates",
  ],
});

export default function CertificateVerifyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
