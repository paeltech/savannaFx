import React from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { FeatureList } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import { FieldRow, FormActions, SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { showError, showSuccess } from "@/utils/toast";
import { Form } from "@/components/ui/form";
import { CalendarDays, Cpu, GraduationCap, Newspaper } from "lucide-react";

const collaborationSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional().or(z.literal("")),
  company: z.string().min(2, "Company name must be at least 2 characters"),
  collaborationType: z.string().min(1, "Please select a collaboration type"),
  website: z.string().url("Please enter a valid website URL").optional().or(z.literal("")),
  subject: z.string().min(5, "Subject must be at least 5 characters"),
  message: z.string().min(20, "Message must be at least 20 characters"),
});

type CollaborationFormValues = z.infer<typeof collaborationSchema>;

const collaborationTypes = [
  { value: "content", label: "Content creation and marketing" },
  { value: "affiliate", label: "Affiliate partnership" },
  { value: "education", label: "Educational partnership" },
  { value: "technology", label: "Technology integration" },
  { value: "events", label: "Events and webinars" },
  { value: "media", label: "Media and press" },
  { value: "influencer", label: "Influencer collaboration" },
  { value: "strategic", label: "Strategic partnership" },
  { value: "other", label: "Other" },
];

const areas = [
  { icon: GraduationCap, title: "Education", description: "Courses and learning material for traders." },
  { icon: CalendarDays, title: "Events", description: "Webinars, workshops and community sessions." },
  { icon: Newspaper, title: "Content and media", description: "Editorial work, interviews and press." },
  { icon: Cpu, title: "Technology", description: "Tools and integrations that support a disciplined process." },
];

const Collaborations: React.FC = () => {
  const { session } = useSupabaseSession();
  const form = useForm<CollaborationFormValues>({
    resolver: zodResolver(collaborationSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      collaborationType: "",
      website: "",
      subject: "",
      message: "",
    },
  });

  const onSubmit = async (values: CollaborationFormValues) => {
    try {
      const payload = {
        user_id: session?.user?.id || null,
        name: values.name,
        email: values.email,
        phone: values.phone || null,
        company: values.company,
        collaboration_type: values.collaborationType,
        website: values.website || null,
        subject: values.subject,
        message: values.message,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("collaborations").insert(payload);

      if (error) {
        showError(error.message || "Failed to submit collaboration enquiry. Please try again.");
        throw error;
      }

      showSuccess("Proposal sent. We'll review it and get in touch.");
      form.reset();
    } catch (error) {
      console.error("Collaboration submission error:", error);
    }
  };

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Community"
        title="Collaborations"
        description="Tell us who you are and how you would like to work with SavannaFX."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FieldRow>
                <TextField name="name" label="Full name" autoComplete="name" />
                <TextField name="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
              </FieldRow>
              <FieldRow>
                <TextField name="company" label="Company or organization" autoComplete="organization" />
                <TextField name="phone" label="Phone number" optional type="tel" autoComplete="tel" />
              </FieldRow>
              <FieldRow>
                <SelectField name="collaborationType" label="Type of collaboration" placeholder="Choose a type" options={collaborationTypes} />
                <TextField name="website" label="Website" optional type="url" autoComplete="url" placeholder="https://" />
              </FieldRow>
              <TextField name="subject" label="Subject" placeholder="A short summary of your proposal" />
              <TextAreaField name="message" label="Proposal" placeholder="Describe your idea, who it is for and how we would work together." />
              <FormActions submitLabel="Send proposal" />
            </form>
          </Form>
        </section>

        <aside className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="type-h4 mb-5">Ways to work together</h2>
          <FeatureList items={areas} className="lg:grid-cols-1" />
        </aside>
      </div>
    </DashboardLayout>
  );
};

export default Collaborations;
