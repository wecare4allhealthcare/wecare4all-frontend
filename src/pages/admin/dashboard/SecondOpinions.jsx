import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SectionHead } from "./shared";
import SecondOpinionList from "../../../components/appointmentCare/SecondOpinionList";

export default function SecondOpinions() {
  const { t } = useTranslation();
  const [total, setTotal] = useState(undefined);
  return (
    <div>
      <SectionHead title={t("appointmentCare.secondOpinion.title", "Second Opinions")} count={total} />
      <SecondOpinionList role="admin" onTotal={setTotal} />
    </div>
  );
}
