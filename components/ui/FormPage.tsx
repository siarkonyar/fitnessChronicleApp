import FormLayout, { type FormLayoutProps } from "@/components/ui/FormLayout";
import PageHeader from "@/components/ui/PageHeader";
import React from "react";

export interface FormPageProps extends Omit<FormLayoutProps, "header"> {
  title: string;
  /** One 44 point control at the right of the header. */
  headerRight?: React.ReactNode;
}

/** A form as a page: with a way back, also while it is a skeleton. */
export default function FormPage({
  title,
  headerRight,
  isLoading = false,
  ...layout
}: FormPageProps) {
  return (
    <FormLayout
      header={
        <PageHeader title={title} right={headerRight} isLoading={isLoading} />
      }
      isLoading={isLoading}
      {...layout}
    />
  );
}
