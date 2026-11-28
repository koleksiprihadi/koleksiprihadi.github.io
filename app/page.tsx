export default function Beranda() {
  return (
    <main className="wadah" style={{ paddingTop: "2.5rem" }}>
      <header>
        <p className="catatan" style={{ margin: 0 }}><span className="judul" style={{ fontSize: "1.1rem", color: "var(--tinta)" }}>Terjema</span> by TeknoMaven</p>
      </header>

      <section style={{ marginTop: "2.5rem" }}>
        <h1 className="judul" style={{ fontSize: "var(--teks-3xl)" }}>
          Foto tulisan Jepang, baca artinya dalam beberapa detik.
        </h1>
        <p className="lembut" style={{ fontSize: "var(--teks-besar)", marginTop: "1rem" }}>
          Untuk kemasan, label, papan, dan formulir. Kamu dapat tulisan asli, cara bacanya dengan huruf latin, dan terjemahannya.
        </p>
        <p style={{ marginTop: "1.75rem" }}>
          <a className="tombol tombol-utama" href="/translate/">Buka pemindai</a>
        </p>
      </section>

      <section aria-label="Contoh hasil" style={{ marginTop: "2.5rem" }}>
        <article className="kaca" style={{ padding: "1.25rem 1.25rem 1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "1rem" }}>
            <p className="jepang" style={{ fontSize: "var(--teks-xl)", margin: 0 }}>賞味期限2027年8月</p>
            <span className="hanko" aria-hidden="true">読</span>
          </div>
          <p className="kata-romaji" style={{ fontSize: "var(--teks-besar)", margin: "0.5rem 0 0" }}>
            shōmi kigen 2027 nen 8 tsuki
          </p>
          <p style={{ margin: "0.75rem 0 0", fontSize: "var(--teks-besar)" }}>
            Batas konsumsi terbaik: Agustus 2027
          </p>
          <p className="catatan" style={{ margin: "1rem 0 0" }}>
            Contoh tampilan hasil. Hasil sebenarnya bergantung pada kejelasan foto.
          </p>
        </article>
      </section>

      <section aria-labelledby="cara" style={{ marginTop: "3.5rem" }}>
        <h2 id="cara" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Cara pakainya</h2>
        <ol style={{ paddingLeft: "1.25rem", marginTop: "1rem" }}>
          <li style={{ marginBottom: "0.75rem" }}>Ambil foto atau pilih gambar dari galeri.</li>
          <li style={{ marginBottom: "0.75rem" }}>Teks Jepang dibaca di perangkat, lalu diberi romaji.</li>
          <li>Ketuk "Per kata" untuk melihat arti setiap kata.</li>
        </ol>
      </section>

      <section aria-labelledby="offline" style={{ marginTop: "3rem" }}>
        <h2 id="offline" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Apa yang jalan tanpa internet</h2>
        <ul style={{ paddingLeft: "1.25rem", marginTop: "1rem" }}>
          <li style={{ marginBottom: "0.5rem" }}>Membaca teks Jepang dari foto.</li>
          <li style={{ marginBottom: "0.5rem" }}>Romaji dan arti per kata Inggris.</li>
          <li style={{ marginBottom: "0.5rem" }}>Terjemahan untuk frasa yang sudah ada di memori terkurasi.</li>
        </ul>
        <p className="lembut" style={{ marginTop: "1rem" }}>
          Terjemahan kalimat yang tidak ada di memori memerlukan internet. Fotomu diproses di perangkat dan tidak dikirim ke server kami.
        </p>
      </section>

      <section aria-labelledby="ikut" style={{ marginTop: "3rem" }}>
        <h2 id="ikut" className="judul" style={{ fontSize: "var(--teks-xl)" }}>Ikut menambah memori</h2>
        <p className="lembut" style={{ marginTop: "0.75rem" }}>
          Memori terjemahan adalah file terbuka di repo ini. Frasa baru dan koreksi bisa dikirim lewat pull request.
        </p>
        <p style={{ marginTop: "1rem" }}>
          <a href="https://github.com/koleksiprihadi/koleksiprihadi.github.io/blob/main/CONTRIBUTING.md">Panduan kontribusi</a>
        </p>
      </section>

      <footer className="catatan" style={{ marginTop: "4rem" }}>
        Arti kata: JMdict (CC BY-SA 4.0). OCR: Tesseract.js. Romaji: kuroshiro.
      </footer>
    </main>
  );
}
