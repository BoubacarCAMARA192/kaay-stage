"use client";

import { useTranslations } from "next-intl";
import { deleteMyAccountAction } from "@/server/student/actions";
import { Button } from "@/components/ui/button";

export function DeleteAccountForm({ locale }: { locale: string }) {
  const t = useTranslations("student");
  return (
    <form
      action={deleteMyAccountAction}
      onSubmit={(event) => {
        if (!window.confirm(`${t("deleteAccount")} ?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit" variant="danger" size="sm">
        {t("deleteAccount")}
      </Button>
    </form>
  );
}
