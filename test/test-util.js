import bcrypt from "bcrypt";
import path from "path";
import { prismaClient } from "../src/application/database.js";
import { removeFile } from "../src/utils/file-helper.js";

export const TEST_PASSWORD = "Password_123";
export const TEST_IMAGE_PATH = path.resolve(
  process.cwd(),
  "test",
  "test-files",
  "test-image.jpg",
);

const defaultUser = {
  username: "test",
  email: "test@example.com",
  name: "test",
  token: "test-token",
};

const createdUserIds = [];

// Header Authorization yang sesuai dengan auth-middleware ("Bearer <token>").
export const authHeader = (token = defaultUser.token) => `Bearer ${token}`;

export const createTestUser = async (overrides = {}) => {
  const user = await prismaClient.user.create({
    data: {
      ...defaultUser,
      ...overrides,
      password: await bcrypt.hash(TEST_PASSWORD, 4),
    },
  });
  createdUserIds.push(user.id);
  return user;
};

export const getUserById = async (id) =>
  prismaClient.user.findFirst({ where: { id } });

export const createTestProduct = async (userId, overrides = {}) =>
  prismaClient.product.create({
    data: {
      judul_buku: "test",
      nama_penulis: "test",
      deskripsi: "test",
      harga: "123456",
      userId,
      ...overrides,
    },
  });

export const getTestProduct = async (userId) =>
  prismaClient.product.findFirst({ where: { userId } });

// Menghapus semua data uji (produk, file cover, dan pengguna) yang dibuat tes.
export const removeAllTestData = async () => {
  for (const id of createdUserIds.splice(0)) {
    const products = await prismaClient.product.findMany({
      where: { userId: id },
      select: { cover: true },
    });

    for (const product of products) {
      await removeFile(product.cover);
    }

    await prismaClient.product.deleteMany({ where: { userId: id } });
    await prismaClient.user.deleteMany({ where: { id } });
  }

  // Pengguna yang dibuat lewat endpoint register (tidak tercatat di atas).
  await prismaClient.user.deleteMany({ where: { email: defaultUser.email } });
};
