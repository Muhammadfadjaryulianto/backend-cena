import multer from "multer";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { ResponseError } from "../error/response-error.js";

// Sama seperti open-api.yaml di app.js, path dihitung dari root proyek
// (process.cwd()), sehingga aplikasi dijalankan dari folder root.
const uploadDir = path.resolve(process.cwd(), "uploads", "cover");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Ekstensi file ditentukan dari mimetype yang lolos validasi, bukan dari
// nama file kiriman klien, supaya file berbahaya (mis. .html) tidak bisa
// tersimpan dan disajikan sebagai konten aktif.
const allowedMimeTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const fileFilter = (req, file, cb) => {
  if (Object.hasOwn(allowedMimeTypes, file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ResponseError(400, "Format file tidak didukung"));
  }
};

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    return cb(
      null,
      `${file.fieldname}_${randomUUID()}${allowedMimeTypes[file.mimetype]}`,
    );
  },
});

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
});

export { upload, uploadDir };
