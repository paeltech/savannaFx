import React from "react";
import { useSearchParams } from "react-router-dom";
import { Compass, Eye, GraduationCap, Hourglass, Repeat } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { Reveal } from "@/components/dashboard/motion";
import { ArrowLink, FeatureList, SearchField } from "@/components/dashboard/ui";
import CourseCard from "@/components/course/CourseCard";
import { courses } from "@/components/course/courses";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { showSuccess } from "@/utils/toast";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import FilterSaveBar from "@/components/forms/FilterSaveBar.tsx";

const principles = [
  { icon: Repeat, title: "Discipline", description: "Develop a repeatable process." },
  { icon: Compass, title: "Adaptability", description: "Respond to changing conditions." },
  { icon: Hourglass, title: "Patience", description: "Wait for the right moment." },
  { icon: Eye, title: "Awareness", description: "Understand context and risk." },
];

const CoursePage: React.FC = () => {
  const { session } = useSupabaseSession();
  const [params] = useSearchParams();
  const linkedCourse = params.get("course");
  const [tab, setTab] = React.useState<"all" | "mine">("all");
  const [searchTerm, setSearchTerm] = React.useState("");
  const [levelFilter, setLevelFilter] = React.useState<"all" | "Beginner" | "Advanced">("all");
  const [enrolledIds, setEnrolledIds] = React.useState<string[]>([]);

  const handleEnroll = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;
    // All courses are now free - directly enroll
    if (!enrolledIds.includes(courseId)) {
      setEnrolledIds((prev) => [...prev, courseId]);
    }
    if (session?.user?.id) {
      // Save enrollment to Supabase
      supabase.from("user_course_enrollments").insert({
        user_id: session.user.id,
        course_id: courseId,
      }).then(({ error }) => {
        if (error) {
          throw error;
        }
      });
    }
    showSuccess("You're enrolled in this course.");
  };

  const filtered = courses.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = levelFilter === "all" ? true : c.level === levelFilter;
    const matchesTab = tab === "all" ? true : enrolledIds.includes(c.id);
    return matchesSearch && matchesLevel && matchesTab;
  });

  const reset = () => {
    setSearchTerm("");
    setLevelFilter("all");
    setTab("all");
  };

  return (
    <DashboardLayout>
      <PageHeader eyebrow="Learn" title="Courses" description="Learn the fundamentals. Build a disciplined process.">
        <SlidingTabs
          label="Course views"
          value={tab}
          onChange={setTab}
          options={[
            { value: "all", label: "All courses", count: courses.length },
            { value: "mine", label: "My courses", count: enrolledIds.length },
          ]}
        />
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchField value={searchTerm} onChange={setSearchTerm} placeholder="Search courses" className="md:w-64" />
        <SlidingTabs
          kind="filter"
          label="Filter by level"
          value={levelFilter}
          onChange={setLevelFilter}
          className="self-start md:self-auto"
          options={[
            { value: "all", label: "All levels" },
            { value: "Beginner", label: "Beginner" },
            { value: "Advanced", label: "Advanced" },
          ]}
        />
        <div className="md:ml-auto">
          <FilterSaveBar page="courses" values={{ tab, searchTerm, levelFilter, categoryFilter: "all" }} />
        </div>
      </div>

      <div role="tabpanel" aria-label={tab === "all" ? "All courses" : "My courses"}>
        {filtered.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((course, index) => (
              <Reveal key={course.id} index={index} className="h-full">
                <CourseCard
                  course={course}
                  enrolled={enrolledIds.includes(course.id)}
                  defaultOpen={course.id === linkedCourse}
                  onEnroll={handleEnroll}
                />
              </Reveal>
            ))}
          </div>
        ) : tab === "mine" && enrolledIds.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="You haven't enrolled yet"
            description="Choose a course to add it here."
            action={<Button onClick={reset}>Browse courses</Button>}
          />
        ) : (
          <EmptyState
            icon={GraduationCap}
            title="No courses match"
            description="Try another search term or level."
            action={<Button variant="outline" onClick={reset}>Clear filters</Button>}
          />
        )}
      </div>

      <section className="mt-10 border-t border-border pt-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="type-h3">What our teaching is built on</h2>
            <p className="type-body-small mt-1 text-muted-foreground">Four principles for making informed, disciplined decisions.</p>
          </div>
          <ArrowLink to="/dashboard/one-on-one">Learn one-on-one</ArrowLink>
        </div>
        <FeatureList items={principles} className="xl:grid-cols-4" />
      </section>
    </DashboardLayout>
  );
};

export default CoursePage;
