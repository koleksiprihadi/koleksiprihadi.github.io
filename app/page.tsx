import Kepala from "@/components/Kepala";

export default function Beranda() {
  return (
    <main className="wadah">
      <Kepala aktif="beranda" />

      <section className="kaca" style={{ padding: "1.5rem 1.25rem 1.6rem" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Terjema by TeknoMaven" className="logo-hero" />
        <p className="catatan" style={{ margin: 0, textAlign: "center" }}>Foto tulisan Jepang</p>
        <h1 className="judul" style={{ fontSize: "var(--teks-3xl)", marginTop: "0.6rem" }}>
          Baca kemasan, label, dan formulir Jepang dalam beberapa detik.
        </h1>
        <p className="lembut" style={{ fontSize: "var(--teks-besar)", marginTop: "0.9rem" }}>
          Kamu dapat teks asli, cara bacanya dengan huruf latin, dan terjemahannya. Tanda babi atau alkohol langsung terlihat.
        </p>
        <p style={{ marginTop: "1.4rem" }}>
          <a className="tombol tombol-utama" href="/translate/" style={{ width: "100%" }}>Mulai pindai</a>
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1.1rem" }}>
          <span className="chip">Offline</span>
          <span className="chip">Romaji</span>
          <span className="chip">Per kata</span>
          <span className="chip">Cek halal</span>
        </div>
      </section>

      <section aria-label="Contoh hasil" style={{ marginTop: "1.25rem", display: "grid", gap: "0.9rem" }}>
        <article className="kaca" style={{ padding: "1.1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "1rem" }}>
            <p className="jepang" style={{ fontSize: "var(--teks-xl)", margin: 0 }}>賞味期限2027年8月</p>
            <span className="hanko" aria-hidden="true">読</span>
          </div>
          <p className="kata-romaji" style={{ fontSize: "var(--teks-besar)", margin: "0.4rem 0 0" }}>shōmi kigen 2027 nen 8 tsuki</p>
          <p style={{ margin: "0.6rem 0 0", fontSize: "var(--teks-besar)" }}>Batas konsumsi terbaik: Agustus 2027</p>
        </article>

        <article className="kaca" style={{ padding: "1.1rem" }}>
          <p className="jepang" style={{ fontSize: "var(--teks-xl)", margin: 0 }}>
            <mark className="sorot sorot-merah">豚骨</mark>ラーメン
          </p>
          <p className="kata-romaji" style={{ fontSize: "var(--teks-besar)", margin: "0.4rem 0 0" }}>tonkotsu rāmen</p>
          <p style={{ margin: "0.6rem 0 0", fontSize: "var(--teks-besar)" }}>
            Ramen <mark className="sorot sorot-merah">tulang babi</mark>
          </p>
          <p className="catatan" style={{ margin: "0.6rem 0 0" }}>Contoh tampilan. Bukan sertifikasi halal.</p>
        </article>
      </section>

      <section aria-labelledby="fitur" style={{ marginTop: "2rem" }}>
        <h2 id="fitur" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Yang bisa dilakukan</h2>
        <div className="grid-fitur" style={{ marginTop: "0.9rem" }}>
          <div className="kaca fitur">
            <p className="fitur-judul">Tanpa internet</p>
            <p className="catatan">Pembacaan, romaji, dan arti kata berjalan di HP.</p>
          </div>
          <div className="kaca fitur">
            <p className="fitur-judul">Per kata</p>
            <p className="catatan">Ketuk tombol untuk melihat arti tiap kata.</p>
          </div>
          <div className="kaca fitur">
            <p className="fitur-judul">Indikasi halal</p>
            <p className="catatan">Kata babi dan alkohol ditandai merah, perlu dicek kuning.</p>
          </div>
          <div className="kaca fitur">
            <p className="fitur-judul">Memori terbuka</p>
            <p className="catatan">Frasa terjemahan ada di repo dan bisa ikut diperbaiki.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="cara" style={{ marginTop: "2rem" }}>
        <h2 id="cara" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Cara pakai</h2>
        <ol className="kaca" style={{ margin: "0.9rem 0 0", padding: "1rem 1rem 1rem 2.4rem", display: "grid", gap: "0.6rem" }}>
          <li>Ambil foto atau pilih gambar dari galeri.</li>
          <li>Tulisan dibaca di perangkat, lalu diberi romaji.</li>
          <li>Ketuk Per kata untuk arti tiap kata.</li>
        </ol>
      </section>

      <section aria-labelledby="batas" style={{ marginTop: "2rem" }}>
        <h2 id="batas" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Batasan</h2>
        <div className="kaca" style={{ padding: "1rem", marginTop: "0.9rem" }}>
          <p style={{ margin: 0 }}>
            Indikasi halal hanya dari kata yang ada di teks. Ini tidak menggantikan label halal resmi atau pemeriksaan dari lembaga berwenang.
          </p>
          <p className="lembut" style={{ margin: "0.7rem 0 0" }}>
            Fotomu diproses di perangkat dan tidak dikirim ke server kami. Terjemahan kalimat yang tidak ada di memori memakai layanan pihak ketiga dan butuh internet.
          </p>
        </div>
      </section>

      <section aria-labelledby="ikut" style={{ marginTop: "2rem" }}>
        <h2 id="ikut" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Ikut menambah memori</h2>
        <p className="lembut" style={{ marginTop: "0.6rem" }}>
          Memori terjemahan dan daftar indikasi adalah file terbuka di repo ini. Frasa baru dan koreksi bisa dikirim lewat pull request.
        </p>
        <p style={{ marginTop: "0.9rem" }}>
          <a href="https://github.com/koleksiprihadi/koleksiprihadi.github.io/blob/main/CONTRIBUTING.md">Panduan kontribusi →</a>
        </p>
      </section>

      <footer className="catatan" style={{ marginTop: "3rem" }}>
        Terjema by TeknoMaven. Arti kata: JMdict (CC BY-SA 4.0). OCR: Tesseract.js. Romaji: kuroshiro.
      </footer>
    </main>
  );
}
