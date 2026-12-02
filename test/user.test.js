import supertest from "supertest";
import bcrypt from "bcrypt";
import { app } from "../src/application/app.js";
import {
  TEST_PASSWORD,
  authHeader,
  createTestUser,
  getUserById,
  removeAllTestData,
} from "./test-util.js";

afterEach(async () => {
  await removeAllTestData();
});

describe("POST /api/users", () => {
  it("should register a new user", async () => {
    const result = await supertest(app).post("/api/users").send({
      email: "test@example.com",
      username: "test",
      password: TEST_PASSWORD,
      name: "test",
    });

    expect(result.status).toBe(201);
    expect(result.body.data.email).toBe("test@example.com");
    expect(result.body.data.username).toBe("test");
    expect(result.body.data.name).toBe("test");
    expect(result.body.data.password).toBeUndefined();
  });

  it("should reject if request is invalid", async () => {
    const result = await supertest(app).post("/api/users").send({
      email: "",
      username: "",
      password: "",
      name: "",
    });

    expect(result.status).toBe(400);
    expect(result.body.errors).toBeDefined();
  });

  it("should reject if email is already registered", async () => {
    await createTestUser();

    const result = await supertest(app).post("/api/users").send({
      email: "test@example.com",
      username: "another_username",
      password: TEST_PASSWORD,
      name: "another name",
    });

    expect(result.status).toBe(400);
    expect(result.body.errors).toBe("Email already exists");
  });

  it("should reject if username is already registered", async () => {
    await createTestUser();

    const result = await supertest(app).post("/api/users").send({
      email: "another@example.com",
      username: "test",
      password: TEST_PASSWORD,
      name: "another name",
    });

    expect(result.status).toBe(400);
    expect(result.body.errors).toBe("Username already exists");
  });
});

describe("POST /api/users/login", () => {
  beforeEach(async () => {
    await createTestUser();
  });

  it("should login with email", async () => {
    const result = await supertest(app).post("/api/users/login").send({
      email: "test@example.com",
      password: TEST_PASSWORD,
    });

    expect(result.status).toBe(200);
    expect(result.body.data.token).toBeDefined();
    expect(result.body.data.token).not.toBe("test-token");
  });

  it("should login with username", async () => {
    const result = await supertest(app).post("/api/users/login").send({
      username: "test",
      password: TEST_PASSWORD,
    });

    expect(result.status).toBe(200);
    expect(result.body.data.token).toBeDefined();
  });

  it("should reject if request is invalid", async () => {
    const result = await supertest(app).post("/api/users/login").send({
      email: "",
      password: "",
    });

    expect(result.status).toBe(400);
    expect(result.body.errors).toBeDefined();
  });

  it("should reject if password is wrong", async () => {
    const result = await supertest(app).post("/api/users/login").send({
      email: "test@example.com",
      password: "wrong_password",
    });

    expect(result.status).toBe(401);
    expect(result.body.errors).toBeDefined();
  });

  it("should reject if email is unregistered", async () => {
    const result = await supertest(app).post("/api/users/login").send({
      email: "unregistered@example.com",
      password: TEST_PASSWORD,
    });

    expect(result.status).toBe(401);
    expect(result.body.errors).toBeDefined();
  });

  it("should reject if username is unregistered", async () => {
    const result = await supertest(app).post("/api/users/login").send({
      username: "unregistered_user",
      password: TEST_PASSWORD,
    });

    expect(result.status).toBe(401);
    expect(result.body.errors).toBeDefined();
  });
});

describe("GET /api/users/current", () => {
  beforeEach(async () => {
    await createTestUser();
  });

  it("should get the current user", async () => {
    const result = await supertest(app)
      .get("/api/users/current")
      .set("Authorization", authHeader());

    expect(result.status).toBe(200);
    expect(result.body.data.username).toBe("test");
    expect(result.body.data.name).toBe("test");
    expect(result.body.data.password).toBeUndefined();
  });

  it("should reject if token is invalid", async () => {
    const result = await supertest(app)
      .get("/api/users/current")
      .set("Authorization", authHeader("wrong-token"));

    expect(result.status).toBe(401);
    expect(result.body.errors).toBeDefined();
  });

  it("should reject if the Bearer prefix is missing", async () => {
    const result = await supertest(app)
      .get("/api/users/current")
      .set("Authorization", "test-token");

    expect(result.status).toBe(401);
  });

  it("should reject if there is no Authorization header", async () => {
    const result = await supertest(app).get("/api/users/current");

    expect(result.status).toBe(401);
  });
});

describe("PATCH /api/users/current", () => {
  let user;

  beforeEach(async () => {
    user = await createTestUser();
  });

  it("should update all fields", async () => {
    const result = await supertest(app)
      .patch("/api/users/current")
      .set("Authorization", authHeader())
      .send({
        email: "new@example.com",
        username: "new_username",
        password: "New_Password_1",
        name: "New Name",
      });

    expect(result.status).toBe(200);
    expect(result.body.data.username).toBe("new_username");
    expect(result.body.data.email).toBe("new@example.com");
    expect(result.body.data.name).toBe("New Name");

    const saved = await getUserById(user.id);
    expect(await bcrypt.compare("New_Password_1", saved.password)).toBe(true);
  });

  it("should update only the name", async () => {
    const result = await supertest(app)
      .patch("/api/users/current")
      .set("Authorization", authHeader())
      .send({ name: "New Name" });

    expect(result.status).toBe(200);
    expect(result.body.data.username).toBe("test");
    expect(result.body.data.email).toBe("test@example.com");
    expect(result.body.data.name).toBe("New Name");
  });

  it("should update only the password and store it hashed", async () => {
    const result = await supertest(app)
      .patch("/api/users/current")
      .set("Authorization", authHeader())
      .send({ password: "New_Password_1" });

    expect(result.status).toBe(200);

    const saved = await getUserById(user.id);
    expect(saved.password).not.toBe("New_Password_1");
    expect(await bcrypt.compare("New_Password_1", saved.password)).toBe(true);
  });

  it("should reject if token is invalid", async () => {
    const result = await supertest(app)
      .patch("/api/users/current")
      .set("Authorization", authHeader("wrong-token"))
      .send({ name: "New Name" });

    expect(result.status).toBe(401);
  });
});

describe("DELETE /api/users/logout", () => {
  let user;

  beforeEach(async () => {
    user = await createTestUser();
  });

  it("should logout and clear the token", async () => {
    const result = await supertest(app)
      .delete("/api/users/logout")
      .set("Authorization", authHeader());

    expect(result.status).toBe(200);
    expect(result.body.data).toBe("berhasil logout");

    const saved = await getUserById(user.id);
    expect(saved.token).toBeNull();
  });

  it("should reject if token is invalid", async () => {
    const result = await supertest(app)
      .delete("/api/users/logout")
      .set("Authorization", authHeader("wrong-token"));

    expect(result.status).toBe(401);
  });
});
