import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, Clock, Signal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { PatternCover, Tag } from "@/components/dashboard/ui";
import { enquiryHref } from "@/utils/dashboard";
import { courseDuration, type Course } from "./courses";

type Props = {
  course: Course;
  enrolled?: boolean;
  defaultOpen?: boolean;
  onEnroll: (courseId: string) => void;
};

const CourseCard: React.FC<Props> = ({ course, enrolled, defaultOpen = false, onEnroll }) => {
  const [detailsOpen, setDetailsOpen] = React.useState(defaultOpen);
  const isFree = course.price === 0;
  const price = isFree ? "Free" : `$${course.price}`;

  const meta = (
    <ul className="type-body-small flex flex-wrap gap-x-5 gap-y-2 text-foreground-secondary">
      <li className="flex items-center gap-2"><Signal aria-hidden="true" className="h-4 w-4 text-primary" />{course.level}</li>
      <li className="flex items-center gap-2"><BookOpen aria-hidden="true" className="h-4 w-4 text-primary" />{course.lessonsCount} lessons</li>
      <li className="flex items-center gap-2"><Clock aria-hidden="true" className="h-4 w-4 text-primary" />{courseDuration(course)}</li>
    </ul>
  );

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative">
        <PatternCover variant={course.premium ? "copper" : "contour"} seed={course.premium ? 0 : 2} className="h-44" />
        <div className="absolute left-4 top-4 flex gap-2">
          <Tag className="bg-background text-foreground">{course.premium ? "Premium" : course.level}</Tag>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="type-overline text-primary">{course.author}</p>
        <h2 className="type-h2 mt-2">
          <button type="button" onClick={() => setDetailsOpen(true)} className="rounded-sm text-left transition-colors hover:text-primary">
            {course.title}
          </button>
        </h2>
        <p className="type-body-small mt-2 text-muted-foreground">{course.description}</p>
        <div className="mb-6 mt-5">{meta}</div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          {enrolled ? (
            <Tag tone="gain" icon={CheckCircle2}>Enrolled</Tag>
          ) : (
            <span className="text-xl font-bold tabular-nums">{price}</span>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setDetailsOpen(true)}>Details</Button>
            {!enrolled && (
              <Button className="font-bold" onClick={() => onEnroll(course.id)}>
                {isFree ? "Enroll free" : "Enroll"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-card">
          <DialogHeader className="text-left">
            <DialogTitle className="type-h2 pr-6">{course.title}</DialogTitle>
            <DialogDescription>By {course.author}</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <p className="type-body text-foreground-secondary">{course.description}</p>
            {meta}
            <div className="flex items-center justify-between rounded-lg bg-background px-4 py-3">
              <span className="type-body-small text-muted-foreground">Price</span>
              <span className="font-bold tabular-nums">{price}</span>
            </div>
            <p className="type-body-small text-muted-foreground">
              Have a question about this course?{" "}
              <Link to={enquiryHref(`Question about ${course.title}`, "course")} className="text-primary underline-offset-4 hover:underline">
                Ask our team
              </Link>
            </p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDetailsOpen(false)}>Close</Button>
            {enrolled ? (
              <Button disabled>Enrolled</Button>
            ) : (
              <Button
                className="font-bold"
                onClick={() => {
                  onEnroll(course.id);
                  setDetailsOpen(false);
                }}
              >
                {isFree ? "Enroll free" : `Buy for $${course.price}`}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
};

export default CourseCard;
