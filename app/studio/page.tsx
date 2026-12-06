import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/studio/admin";
import StudioDashboard from "@/components/studio-dashboard";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const { user, isAdmin } = await getAdminContext();

  if (!user) redirect("/auth?next=%2Fstudio");

  if (!isAdmin) {
    return (
      <main className="studio-shell">
        <section className="studio-access-card">
          <span className="studio-kicker">DRAMORA CREATOR STUDIO</span>
          <h1>Access not enabled</h1>
          <p>This account is signed in, but it is not on the DRAMORA administrator allowlist.</p>
          <p>Sign in with your owner account after it has been added to <code>public.admin_users</code>.</p>
          <Link href="/">Return to DRAMORA</Link>
        </section>
      </main>
    );
  }

  return <StudioDashboard email={user.email ?? "Administrator"} />;
}
