import { expect, test } from "../../fixtures/apiTest";

// EXAMPLE spec against a public demo API; replace it with tests for your own service.
// Set API_URL (see .env.example) to your own service.
test.describe("posts API", { tag: "@api" }, () => {
  test(
    "GET /posts/1 returns the post",
    { tag: "@smoke" },
    async ({ authenticatedRequest }) => {
      const response = await authenticatedRequest.get("/posts/1");

      expect(response.ok()).toBeTruthy();
      expect(await response.json()).toMatchObject({ id: 1, userId: 1 });
    },
  );

  test("POST /posts creates a post", async ({ authenticatedRequest, cleanup }) => {
    const response = await authenticatedRequest.post("/posts", {
      data: { title: "hello", body: "world", userId: 1 },
    });

    expect(response.status()).toBe(201);
    const post = await response.json();
    expect(post).toMatchObject({ title: "hello" });

    // Runs after the test, even if an assertion below fails
    cleanup.add(() => authenticatedRequest.delete(`/posts/${post.id}`));
  });
});
