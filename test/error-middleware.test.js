import { errorMiddleware } from "../src/middleware/error-middleware.js";
import { ResponseError } from "../src/error/response-error.js";

const createMockResponse = () => {
  const res = { headersSent: false };
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockImplementation(() => {
    // Meniru perilaku Express: mengirim respons kedua akan melempar error.
    if (res.headersSent) {
      throw new Error("ERR_HTTP_HEADERS_SENT");
    }
    res.headersSent = true;
    return res;
  });
  return res;
};

describe("errorMiddleware", () => {
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it("should respond only once for a ResponseError", async () => {
    const res = createMockResponse();

    await errorMiddleware(new ResponseError(404, "product is not found"), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith({ errors: "product is not found" });
  });

  it("should respond 500 for an unexpected error", async () => {
    const res = createMockResponse();

    await errorMiddleware(new Error("boom"), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ errors: "Internal Server Error" });
  });
});
