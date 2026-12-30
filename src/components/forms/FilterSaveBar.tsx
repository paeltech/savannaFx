"use client";

import React from "react";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { showError, showSuccess } from "@/utils/toast";

type Props = {
  page: "courses" | "events";
  values: Record<string, string>;
};

const FilterSaveBar: React.FC<Props> = ({ page, values }) => {
  const { session } = useSupabaseSession();

  const handleSave = async () => {
    if (!session?.user?.id) {
      showError("You must be signed in to save filters");
      throw new Error("Not authenticated");
    }
    const { error } = await supabase
      .from("user_filters")
      .insert({ user_id: session.user.id, page, data: values });
    if (error) {
      showError(error.message);
      throw error;
    }
    showSuccess("Filters saved");
  };

  return (
    <Button variant="ghost" className="text-muted-foreground" onClick={handleSave}>
      <Bookmark aria-hidden="true" />
      Save filters
    </Button>
  );
};

export default FilterSaveBar;