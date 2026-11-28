import type { ReactNode } from "react";
import type { Temuan } from "@/lib/halal";

/** Menampilkan teks dengan latar merah (babi/alkohol) atau kuning (perlu dicek) pada kata temuan. */
export default function Sorot({ teks, temuan }: { teks: string; temuan: Temuan[] }) {
  if (temuan.length === 0) return <>{teks}</>;

  const bagian: ReactNode[] = [];
  let posisi = 0;
  temuan.forEach((t, i) => {
    if (t.mulai > posisi) bagian.push(teks.slice(posisi, t.mulai));
    bagian.push(
      <mark
        key={i}
        className={t.kategori === "perlu-dicek" ? "sorot sorot-kuning" : "sorot sorot-merah"}
        title={t.kategori === "babi" ? "Indikasi babi" : t.kategori === "alkohol" ? "Indikasi alkohol" : "Perlu dicek kehalalannya"}
      >
        {teks.slice(t.mulai, t.akhir)}
      </mark>,
    );
    posisi = t.akhir;
  });
  if (posisi < teks.length) bagian.push(teks.slice(posisi));
  return <>{bagian}</>;
}
