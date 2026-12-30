import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { IconTile } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import RiskNote from "@/components/common/RiskNote";
import { FieldRow, FormActions, SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { showError, showSuccess } from "@/utils/toast";
import { Form } from "@/components/ui/form";
import { Mail, Phone, Clock } from "lucide-react";

const enquirySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional().or(z.literal("")),
  enquiryType: z.string().min(1, "Please select an enquiry type"),
  subject: z.string().min(5, "Subject must be at least 5 characters"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

type EnquiryFormValues = z.infer<typeof enquirySchema>;

const enquiryTypes = [
  { value: "general", label: "General enquiry" },
  { value: "trading", label: "Trading support" },
  { value: "signals", label: "Signal subscription" },
  { value: "course", label: "Course information" },
  { value: "mentorship", label: "Mentorship program" },
  { value: "technical", label: "Technical support" },
  { value: "billing", label: "Billing and payments" },
  { value: "partnership", label: "Partnerships" },
  { value: "other", label: "Other" },
];

const emptyValues: EnquiryFormValues = { name: "", email: "", phone: "", enquiryType: "", subject: "", message: "" };

const SUPPORT_EMAIL = "info@savannafx.co";

const Enquiry: React.FC = () => {
  const { session } = useSupabaseSession();
  const [searchParams] = useSearchParams();
  const subjectParam = (searchParams.get("subject") ?? "").trim().slice(0, 200);
  const typeParam = searchParams.get("type") ?? "";
  const prefillType = enquiryTypes.some((type) => type.value === typeParam) ? typeParam : "";

  const form = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { ...emptyValues, subject: subjectParam, enquiryType: prefillType },
  });

  // Applies a new prefill when the query changes while the page is open.
  const { setValue } = form;
  useEffect(() => {
    if (subjectParam) setValue("subject", subjectParam);
    if (prefillType) setValue("enquiryType", prefillType);
  }, [subjectParam, prefillType, setValue]);

  const clearForm = () => form.reset(emptyValues);

  const onSubmit = async (values: EnquiryFormValues) => {
    try {
      const payload = {
        user_id: session?.user?.id || null,
        name: values.name,
        email: values.email,
        phone: values.phone || null,
        enquiry_type: values.enquiryType,
        subject: values.subject,
        message: values.message,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("enquiries").insert(payload);

      if (error) {
        showError(error.message || "Failed to submit enquiry. Please try again.");
        throw error;
      }

      showSuccess("Enquiry sent. We'll reply by email.");
      clearForm();
    } catch (error) {
      console.error("Enquiry submission error:", error);
    }
  };

  const contact = [
    {
      icon: Mail,
      label: "Email",
      value: (
        <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline-offset-4 hover:underline">
          {SUPPORT_EMAIL}
        </a>
      ),
    },
    { icon: Phone, label: "Phone", value: "Available on request" },
    { icon: Clock, label: "Response time", value: "Within 24 hours" },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Community"
        title="Support"
        description="Send us a question about your account, a course, mentorship or anything else on SavannaFX."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FieldRow>
                <TextField name="name" label="Full name" autoComplete="name" />
                <TextField name="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
              </FieldRow>
              <FieldRow>
                <SelectField name="enquiryType" label="Topic" placeholder="Choose a topic" options={enquiryTypes} />
                <TextField name="phone" label="Phone number" optional type="tel" autoComplete="tel" />
              </FieldRow>
              <TextField name="subject" label="Subject" placeholder="A short summary" />
              <TextAreaField name="message" label="Message" placeholder="Tell us what you need help with." />
              <FormActions submitLabel="Send enquiry" onClear={clearForm} />
            </form>
          </Form>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="type-h4 mb-5">Contact details</h2>
            <ul className="space-y-5">
              {contact.map((item) => (
                <li key={item.label} className="flex items-center gap-3">
                  <IconTile icon={item.icon} />
                  <div className="min-w-0">
                    <p className="type-caption text-muted-foreground">{item.label}</p>
                    <p className="type-body-small mt-0.5">{item.value}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <RiskNote tone="info" title="Keep your account safe">
            Never include passwords, PINs or one-time codes in a message.
          </RiskNote>
        </aside>
      </div>
    </DashboardLayout>
  );
};

export default Enquiry;
