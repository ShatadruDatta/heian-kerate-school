import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="grid justify-items-start gap-3 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
      <p className="max-w-prose text-muted-foreground">
        This record doesn’t exist, or it belongs to a centre you don’t manage.
      </p>
      <Link href="/admin" className="text-primary underline-offset-4 hover:underline">
        Go to the overview
      </Link>
    </div>
  );
}
