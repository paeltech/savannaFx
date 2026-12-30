import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Receipt, UsersRound } from "lucide-react";
import { CellStack, DataTable, Initials, InlineLink, ListState, QuietNote, StatusTag } from "@/components/admin/ui";
import { AnalysisBody, MoreAnalyses } from "@/components/dashboard/AnalysisPage";
import { DetailCard, DetailLayout, FactList } from "@/components/dashboard/detail";
import { AnimatedBar } from "@/components/dashboard/motion";
import { ArrowLink, ListSkeleton, LoadError, RiskTag } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { useAnalysisPurchases, useEventRegistrations, usePerson, type Person } from "@/hooks/use-admin-data";
import type { AnalysisPreview, AnalysisRecord, MemberEvent } from "@/hooks/use-member-data";
import { adminLinks, formatUsd, personName, shortId } from "@/utils/admin";
import { formatDate, formatPair } from "@/utils/dashboard";

const when = (value: string | null | undefined) => formatDate(value, "d MMM yyyy, HH:mm");

export const PersonLink = ({ id, person }: { id: string; person?: Person | null }) => (
  <InlineLink to={adminLinks.user(id)}>{personName(person, id)}</InlineLink>
);

/** Link to a user whose name still has to be looked up. */
export const UserLink = ({ id }: { id: string }) => {
  const { data, isLoading } = usePerson(id);
  return isLoading ? <span className="text-foreground-subtle">{shortId(id)}</span> : <PersonLink id={id} person={data} />;
};

export const AdminAnalysisDetail = ({
  analysis,
  all,
}: {
  analysis: AnalysisRecord & { updated_at?: string; created_by?: string | null };
  all: AnalysisPreview[];
}) => {
  const sales = useAnalysisPurchases(analysis.id);
  const purchases = sales.data?.purchases ?? [];
  const completed = purchases.filter((purchase) => purchase.payment_status === "completed");
  const revenue = completed.reduce((sum, purchase) => sum + Number(purchase.amount_paid), 0);

  return (
    <DetailLayout
      aside={
        <>
          <DetailCard title="Details">
            <FactList
              items={[
                ["Instrument", formatPair(analysis.trading_pair)],
                ["Analysis date", formatDate(analysis.analysis_date)],
                ["Price", formatUsd(analysis.price)],
                ["Risk", analysis.risk_level ? <RiskTag level={analysis.risk_level} /> : "Not set"],
                ["Author", analysis.created_by && <UserLink id={analysis.created_by} />],
                ["Added", when(analysis.created_at)],
                ["Last edited", analysis.updated_at !== analysis.created_at && when(analysis.updated_at)],
              ]}
            />
          </DetailCard>
          <DetailCard title="Purchases">
            {sales.isLoading ? (
              <ListSkeleton rows={2} />
            ) : sales.isError ? (
              <LoadError nested what="purchases" onRetry={() => sales.refetch()} />
            ) : purchases.length === 0 ? (
              <QuietNote icon={Receipt}>No one has bought this analysis yet.</QuietNote>
            ) : (
              <>
                <FactList
                  items={[
                    ["Completed", `${completed.length} of ${purchases.length}`],
                    ["Revenue", formatUsd(revenue)],
                  ]}
                />
                <ul className="-mx-2 mt-4 border-t border-border pt-2">
                  {purchases.slice(0, 5).map((purchase) => (
                    <li key={purchase.id}>
                      <Link
                        to={adminLinks.user(purchase.user_id)}
                        className="flex items-center justify-between gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-surface-raised"
                      >
                        <span className="min-w-0">
                          <span className="type-label block truncate">{personName(sales.data.people[purchase.user_id], purchase.user_id)}</span>
                          <span className="type-caption block text-muted-foreground">{formatDate(purchase.purchased_at)}</span>
                        </span>
                        <StatusTag status={purchase.payment_status} />
                      </Link>
                    </li>
                  ))}
                </ul>
                <ArrowLink to={adminLinks.purchases(analysis.id)} className="mt-3">Manage purchases</ArrowLink>
              </>
            )}
          </DetailCard>
          <MoreAnalyses current={analysis.id} items={all} href={adminLinks.analysis} />
        </>
      }
    >
      <AnalysisBody analysis={analysis} />
    </DetailLayout>
  );
};

type AdminEvent = MemberEvent & {
  registration_start_date: string | null;
  registration_end_date: string | null;
  created_at: string;
  created_by: string | null;
};

const PAGE = 20;

export const AdminEventDetail = ({ event, cover }: { event: AdminEvent; cover: ReactNode }) => {
  const [shown, setShown] = useState(PAGE);
  const list = useEventRegistrations(event.id);
  const registrations = list.data?.registrations ?? [];
  const registered = event.registration_count || 0;
  const paid = event.price_type === "Paid";

  return (
    <div className="space-y-8">
      <DetailLayout
        aside={
          <>
            <DetailCard title="Capacity">
              <p className="type-numeric-large">
                {registered}
                <span className="type-body ml-1.5 text-muted-foreground">of {event.capacity}</span>
              </p>
              <AnimatedBar
                className="my-4"
                segments={[{ key: "registered", className: "bg-primary", value: event.capacity > 0 ? Math.min(100, (registered / event.capacity) * 100) : 0 }]}
              />
              <FactList
                items={[
                  ["Price", paid ? formatUsd(event.price) : "Free"],
                  ["Registration opens", when(event.registration_start_date)],
                  ["Registration closes", when(event.registration_end_date)],
                ]}
              />
              {event.status !== "published" && (
                <p className="type-caption mt-4 rounded-md bg-surface-raised p-3 text-foreground-secondary">
                  Members can only open published events.
                </p>
              )}
            </DetailCard>
            <DetailCard title="Details">
              <FactList
                items={[
                  ["Starts", when(event.start_date) || "To be announced"],
                  ["Ends", when(event.end_date)],
                  ["Location", event.location || "To be announced"],
                  ["Created by", event.created_by && <UserLink id={event.created_by} />],
                  ["Created", when(event.created_at)],
                ]}
              />
            </DetailCard>
          </>
        }
      >
        <div className="overflow-hidden rounded-xl border border-border">{cover}</div>
        <DetailCard title="About this event">
          <p className="max-w-prose whitespace-pre-line break-words leading-7 text-foreground-secondary">{event.description}</p>
        </DetailCard>
      </DetailLayout>

      <section className="space-y-4">
        <h2 className="type-h3">Registrations</h2>
        <ListState
          what="registrations"
          loading={list.isLoading}
          failed={list.isError}
          onRetry={() => list.refetch()}
          count={registrations.length}
          empty={{ icon: UsersRound, title: "No registrations yet", description: "People who register for this event will be listed here." }}
        >
          <DataTable
            label="Registrations"
            rows={registrations.slice(0, shown)}
            rowKey={(registration) => registration.id}
            onOpen={(registration) => adminLinks.user(registration.user_id)}
            columns={[
              {
                header: "Attendee",
                narrow: "title",
                cell: (registration) => {
                  const person = list.data.people[registration.user_id];
                  const name = personName(person, registration.user_id);
                  return (
                    <Link to={adminLinks.user(registration.user_id)} className="flex items-center gap-3 rounded-sm hover:[&_.font-medium]:text-primary">
                      <Initials name={name} />
                      <CellStack primary={name} secondary={person?.email || person?.phone_number} />
                    </Link>
                  );
                },
              },
              { header: "Registered", className: "whitespace-nowrap", cell: (registration) => when(registration.registered_at) || "—" },
              ...(paid
                ? [
                    {
                      header: "Payment",
                      cell: (registration: (typeof registrations)[number]) =>
                        registration.payment_status ? <StatusTag status={registration.payment_status} /> : "—",
                    },
                    {
                      header: "Amount",
                      align: "right" as const,
                      cell: (registration: (typeof registrations)[number]) => formatUsd(registration.amount_paid ?? 0),
                    },
                  ]
                : []),
              { header: "Status", narrow: "badge", cell: (registration) => <StatusTag status={registration.registration_status} /> },
            ]}
          />
          {registrations.length > shown && (
            <div className="mt-5 text-center">
              <Button variant="outline" onClick={() => setShown((count) => count + PAGE)}>
                Show more ({registrations.length - shown} left)
              </Button>
            </div>
          )}
        </ListState>
      </section>
    </div>
  );
};
