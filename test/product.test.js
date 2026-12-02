import supertest from "supertest";
import { app } from "../src/application/app.js";
import {
  TEST_IMAGE_PATH,
  authHeader,
  createTestProduct,
  createTestUser,
  getTestProduct,
  removeAllTestData,
} from "./test-util.js";

const productFields = {
  judul_buku: "test",
  nama_penulis: "test",
  deskripsi: "test",
  harga: "123456",
};

let user;
let otherUser;

beforeEach(async () => {
  user = await createTestUser();
  otherUser = await createTestUser({
    username: "other",
    email: "other@example.com",
    name: "other",
    token: "other-token",
  });
});

afterEach(async () => {
  await removeAllTestData();
});

describe("POST /api/products", () => {
  it("should create a product with a cover", async () => {
    const result = await supertest(app)
      .post("/api/products")
      .set("Authorization", authHeader())
      .field(productFields)
      .attach("cover", TEST_IMAGE_PATH);

    expect(result.status).toBe(201);
    expect(result.body.data.id).toBeDefined();
    expect(result.body.data.judul_buku).toBe("test");
    expect(result.body.data.nama_penulis).toBe("test");
    expect(result.body.data.deskripsi).toBe("test");
    expect(result.body.data.harga).toBe("123456");
    expect(result.body.data.cover).toMatch(/\/api\/cover\/cover_.+\.jpg$/);
  });

  it("should create a product without a cover", async () => {
    const result = await supertest(app)
      .post("/api/products")
      .set("Authorization", authHeader())
      .field(productFields);

    expect(result.status).toBe(201);
    expect(result.body.data.cover).toBeNull();
  });

  it("should derive the file extension from the mimetype, not the filename", async () => {
    const result = await supertest(app)
      .post("/api/products")
      .set("Authorization", authHeader())
      .field(productFields)
      .attach("cover", Buffer.from("<script>alert(1)</script>"), {
        filename: "evil.html",
        contentType: "image/png",
      });

    expect(result.status).toBe(201);
    expect(result.body.data.cover).toMatch(/\.png$/);
    expect(result.body.data.cover).not.toMatch(/\.html/);
  });

  it("should reject an unsupported file type", async () => {
    const result = await supertest(app)
      .post("/api/products")
      .set("Authorization", authHeader())
      .field(productFields)
      .attach("cover", Buffer.from("plain text"), {
        filename: "note.txt",
        contentType: "text/plain",
      });

    expect(result.status).toBe(400);
    expect(result.body.errors).toBe("Format file tidak didukung");
  });

  it("should reject if the request is invalid", async () => {
    const result = await supertest(app)
      .post("/api/products")
      .set("Authorization", authHeader())
      .field({ ...productFields, judul_buku: "" });

    expect(result.status).toBe(400);
    expect(result.body.errors).toBeDefined();
  });

  it("should reject without a token", async () => {
    const result = await supertest(app)
      .post("/api/products")
      .field(productFields);

    expect(result.status).toBe(401);
  });
});

describe("GET /api/products", () => {
  it("should only return the products of the current user", async () => {
    await createTestProduct(user.id, { judul_buku: "milik saya" });
    await createTestProduct(otherUser.id, { judul_buku: "milik orang lain" });

    const result = await supertest(app)
      .get("/api/products")
      .set("Authorization", authHeader());

    expect(result.status).toBe(200);
    expect(result.body.data).toHaveLength(1);
    expect(result.body.data[0].judul_buku).toBe("milik saya");
  });
});

describe("GET /api/products/:productId", () => {
  it("should get a product", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .get(`/api/products/${product.id}`)
      .set("Authorization", authHeader());

    expect(result.status).toBe(200);
    expect(result.body.data.id).toBe(product.id);
    expect(result.body.data.judul_buku).toBe(product.judul_buku);
    expect(result.body.data.harga).toBe(product.harga);
  });

  it("should return 404 if the product does not exist", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .get(`/api/products/${product.id + 1}`)
      .set("Authorization", authHeader());

    expect(result.status).toBe(404);
  });

  it("should not expose a product owned by another user", async () => {
    const product = await createTestProduct(otherUser.id);

    const result = await supertest(app)
      .get(`/api/products/${product.id}`)
      .set("Authorization", authHeader());

    expect(result.status).toBe(404);
  });
});

describe("PUT /api/products/:productId", () => {
  it("should update an existing product", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .put(`/api/products/${product.id}`)
      .set("Authorization", authHeader())
      .field({
        judul_buku: "judul baru",
        nama_penulis: "penulis baru",
        deskripsi: "deskripsi baru",
        harga: "678910",
      })
      .attach("cover", TEST_IMAGE_PATH);

    expect(result.status).toBe(200);
    expect(result.body.data.id).toBe(product.id);
    expect(result.body.data.judul_buku).toBe("judul baru");
    expect(result.body.data.nama_penulis).toBe("penulis baru");
    expect(result.body.data.deskripsi).toBe("deskripsi baru");
    expect(result.body.data.harga).toBe("678910");
    expect(result.body.data.cover).toMatch(/\.jpg$/);
  });

  it("should reject if the request is invalid", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .put(`/api/products/${product.id}`)
      .set("Authorization", authHeader())
      .field({
        judul_buku: "",
        nama_penulis: "",
        deskripsi: "deskripsi baru",
        harga: "6789101234059876",
      });

    expect(result.status).toBe(400);
  });

  it("should return 404 if the product does not exist", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .put(`/api/products/${product.id + 1}`)
      .set("Authorization", authHeader())
      .field({ ...productFields, judul_buku: "judul baru" });

    expect(result.status).toBe(404);
  });

  it("should not update a product owned by another user", async () => {
    const product = await createTestProduct(otherUser.id);

    const result = await supertest(app)
      .put(`/api/products/${product.id}`)
      .set("Authorization", authHeader())
      .field({ ...productFields, judul_buku: "judul baru" });

    expect(result.status).toBe(404);

    const saved = await getTestProduct(otherUser.id);
    expect(saved.judul_buku).toBe("test");
  });
});

describe("DELETE /api/products/:productId", () => {
  it("should delete an existing product", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .delete(`/api/products/${product.id}`)
      .set("Authorization", authHeader());

    expect(result.status).toBe(200);
    expect(result.body.data).toBe("berhasil di hapus");
    expect(await getTestProduct(user.id)).toBeNull();
  });

  it("should return 404 if the product does not exist", async () => {
    const product = await createTestProduct(user.id);

    const result = await supertest(app)
      .delete(`/api/products/${product.id + 1}`)
      .set("Authorization", authHeader());

    expect(result.status).toBe(404);
  });

  it("should not delete a product owned by another user", async () => {
    const product = await createTestProduct(otherUser.id);

    const result = await supertest(app)
      .delete(`/api/products/${product.id}`)
      .set("Authorization", authHeader());

    expect(result.status).toBe(404);
    expect(await getTestProduct(otherUser.id)).not.toBeNull();
  });
});
