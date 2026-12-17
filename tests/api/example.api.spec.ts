import { expect, test } from "../../fixtures/baseTest";

// EXAMPLE spec against a public demo API; replace it with tests for your own service.
// Sample API spec against a public demo API. Set API_URL (see .env.example) to
// your own service and replace these calls.
test.describe("posts API", { tag: "@api" }, () => {
  test("GET /posts/1 returns the post", { tag: "@smoke" }, async ({ request }) => {
    const response = await request.get("/posts/1");

    expect(response.ok()).toBeTruthy();
    expect(await response.json()).toMatchObject({ id: 1, userId: 1 });
  });

  test("POST /posts creates a post", async ({ request }) => {
    const response = await request.post("/posts", {
      data: { title: "hello", body: "world", userId: 1 },
    });

    expect(response.status()).toBe(201);
    expect(await response.json()).toMatchObject({ title: "hello" });
  });
});
