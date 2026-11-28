export default function Home() {
  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Teks JP → ID</h1>
      <p>Foto teks Jepang. Proses OCR akan ditambahkan di langkah berikutnya.</p>
      <input type="file" accept="image/*" capture="environment" />
    </main>
  );
}
