import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-2xl font-bold text-plum">هذه الصفحة غير موجودة</h1>
      <Link
        href="/"
        className="tap mt-4 inline-flex items-center rounded-full bg-plum px-6 text-white"
      >
        العودة إلى لوحتي
      </Link>
    </div>
  );
}
