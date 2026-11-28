"use client";

import { useEffect, useRef } from "react";

export type KataTampil = {
  permukaan: string;
  romaji: string;
  bacaan?: string;
  arti?: string;
  pos?: string;
};

type Props = {
  judul: string;
  kata: KataTampil[] | null;
  onClose: () => void;
};

/** Popup arti per kata. Memakai elemen <dialog> bawaan agar fokus dan tombol Esc sudah ditangani. */
export default function KataDialog({ judul, kata, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (kata && !d.open) d.showModal();
    if (!kata && d.open) d.close();
  }, [kata]);

  return (
    <dialog
      ref={ref}
      className="kata-dialog"
      aria-labelledby="kata-dialog-judul"
      onClose={onClose}
      onClick={(e) => {
        // Klik di area luar kotak menutup popup
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="kata-dialog-isi">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "1rem" }}>
          <h2 id="kata-dialog-judul" className="judul jepang" style={{ fontSize: "var(--teks-besar)", margin: 0 }}>
            {judul}
          </h2>
          <button className="tombol" onClick={() => ref.current?.close()} style={{ minHeight: 40, padding: "0.4rem 0.9rem" }}>
            Tutup
          </button>
        </div>

        {kata && kata.length > 0 ? (
          <ul className="daftar-kata" style={{ marginTop: "1rem" }}>
            {kata.map((k, i) => (
              <li key={i}>
                <div>
                  <span className="jepang" style={{ fontSize: "var(--teks-besar)" }}>{k.permukaan}</span>
                  <div className="kata-romaji">{k.romaji}</div>
                </div>
                <div>
                  {k.arti ? (
                    <>
                      <div>{k.arti}</div>
                      {k.bacaan && <div className="kata-romaji">{k.bacaan}</div>}
                    </>
                  ) : (
                    <span className="lembut">Arti tidak ditemukan di kamus</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lembut" style={{ marginTop: "1rem" }}>Tidak ada kata isi yang bisa dicari artinya.</p>
        )}
      </div>
    </dialog>
  );
}
