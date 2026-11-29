type Props = { aktif: "beranda" | "pindai" | "pengaturan" };

/** Bagian atas aplikasi: merek dan navigasi dua tab yang bisa disentuh. */
export default function Kepala({ aktif }: Props) {
  return (
    <header className="kepala">
      <div className="merek">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-mark.png" alt="" className="merek-tanda" />
        <div>
          <div className="judul merek-nama">Terjema</div>
          <div className="catatan">by TeknoMaven</div>
        </div>
      </div>
      <nav aria-label="Navigasi utama" className="segmen">
        <a href="/" className="segmen-item" aria-current={aktif === "beranda" ? "page" : undefined}>Beranda</a>
        <a href="/translate/" className="segmen-item" aria-current={aktif === "pindai" ? "page" : undefined}>Pindai</a>
        <a href="/pengaturan/" className="segmen-item" aria-current={aktif === "pengaturan" ? "page" : undefined}>Pengaturan</a>
      </nav>
    </header>
  );
}
