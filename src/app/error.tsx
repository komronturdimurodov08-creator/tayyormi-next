"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";

/** Global xato holati: foydalanuvchiga tushunarli xabar va qayta urinish tugmasi. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-md text-center">
        <AlertTriangle className="mx-auto size-10 text-gold" />
        <h1 className="mt-4 text-xl font-semibold">{t("common.error")}</h1>
        <p className="mt-2 text-muted-foreground">{t("Sahifani yuklab bo'lmadi. Birozdan keyin qayta urinib ko'ring.")}</p>
        <Button className="mt-6" onClick={reset}>
          {t("common.retry")}
        </Button>
      </div>
    </div>
  );
}
