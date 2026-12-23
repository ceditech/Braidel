import {
  getActiveOpportunities,
  getApplicantsForSalon,
  getApplicationsForBraider,
  getOpportunitiesForSalon,
  type ApplicantDTO,
  type ApplicationDTO,
  type OpportunityDTO,
} from "@/db/queries";
import {
  requireOnboardedUser,
  getAdminPreviewRole,
  previewRoleToDbRole,
} from "@/lib/authenticated-user";
import { isMarketplaceAdmin } from "@/lib/admin-auth";
import { Alert } from "@/components/ui/Alert";
import pageStyles from "./DashboardPages.module.css";
import { DashboardClient } from "./DashboardClient";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireOnboardedUser();

  const previewRole = user.role === "admin" ? await getAdminPreviewRole() : null;
  if (user.role === "admin" && !previewRole) {
    // Redirect only when the admin portal will accept this user: it sends
    // everyone else back here, which would loop.
    if (isMarketplaceAdmin(user)) redirect("/dashboard/admin");
    return (
      <div className={pageStyles.page}>
        <Alert variant="warning" title="Admin access isn't enabled for this account">
          Your account has the admin role, but its email isn&apos;t on the admin
          list. Ask the site owner to add it, then reload this page.
        </Alert>
      </div>
    );
  }
  const effectiveRole = previewRole ? previewRoleToDbRole(previewRole) : user.role;

  let salonOpportunities: OpportunityDTO[] = [];
  let salonApplicants: ApplicantDTO[] = [];
  let braiderOpportunities: OpportunityDTO[] = [];
  let braiderApplications: ApplicationDTO[] = [];

  if (effectiveRole === "salon_owner") {
    [salonOpportunities, salonApplicants] = await Promise.all([
      getOpportunitiesForSalon(user.clerkId),
      getApplicantsForSalon(user.clerkId),
    ]);
  }

  if (effectiveRole === "braider") {
    [braiderOpportunities, braiderApplications] = await Promise.all([
      getActiveOpportunities(),
      getApplicationsForBraider(user.clerkId),
    ]);
  }

  return (
    <DashboardClient
      firstName={user.firstName || "there"}
      salonOpportunities={salonOpportunities}
      salonApplicants={salonApplicants}
      braiderOpportunities={braiderOpportunities}
      braiderApplications={braiderApplications}
    />
  );
}
