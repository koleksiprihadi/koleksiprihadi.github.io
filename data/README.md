# Memori terjemahan Jepang → Indonesia

`terjemahan-ja-id.json` berisi pasangan teks Jepang dan terjemahan Indonesianya. Aplikasi memakainya untuk
mengenali kalimat dan frasa yang sering muncul di kemasan, label, dan formulir, tanpa perlu internet.

## Format

```json
{ "ja": "賞味期限", "id": "Batas konsumsi terbaik" }
```

- `ja`: teks Jepang persis seperti yang muncul di dokumen (boleh dengan tanda baca dan spasi).
- `id`: terjemahan Indonesia yang natural dan singkat.

## Lisensi

Isi file ini dilisensikan di bawah **CC BY 4.0**. Terjemahan yang kamu kirim dianggap berada di bawah lisensi yang sama.

## Kontribusi

1. Tambahkan entri baru di akhir daftar, atau perbaiki entri yang sudah ada.
2. Pastikan terjemahannya ditulis sendiri atau berasal dari sumber yang lisensinya kompatibel. Jangan menyalin hasil mesin penerjemah tanpa meninjaunya.
3. Buka pull request dengan satu topik per PR, misalnya "tambah istilah label makanan".

## Daftar indikasi halal (`halal-indikasi.json`)

Berisi kata yang menandai indikasi babi (merah), alkohol (merah), atau perlu dicek (kuning). Kategori `pengecualian` dipakai untuk kata yang mengandung kata lain tapi tidak berarti alkohol, misalnya 居酒屋.

Kontribusi tetap lewat PR dengan lisensi CC BY 4.0. Ini indikasi dari kata saja dan tidak menggantikan sertifikasi halal.
