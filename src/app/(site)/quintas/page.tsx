import type { Metadata } from "next";

import { QuintasExplorer } from "@/components/quintas/quintas-explorer";

export const metadata: Metadata = {
  title: "Quintas",
  description: "Nuestra próxima escapada: explorar, comparar, votar y calcular el presupuesto de las quintas del 6 al 9 de febrero.",
};

export default function QuintasPage() {
  return <QuintasExplorer />;
}
