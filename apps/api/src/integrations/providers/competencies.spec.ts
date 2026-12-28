import { createCompetenciesClient } from "./competencies";

const actor = { userId: "learner", canManage: false, managedSubjectIds: [], locale: "fa" };

function fixture(response: Response) {
  const transport = jest.fn(async (_url: string | URL | Request, _options?: RequestInit) => response);
  const client = createCompetenciesClient({
    tenantId: "school",
    apiKey: "test-key",
    baseURL: "https://skills.example.test",
    fetch: transport as typeof fetch,
  });
  return { client, transport };
}

describe("Competencies HTTP contract", () => {
  it("scopes each request and refuses redirects", async () => {
    const { client, transport } = fixture(Response.json({}));
    await client.summary(actor);
    const [url, options] = transport.mock.calls[0];
    expect(url).toBe("https://skills.example.test/competencies/v1/summary");
    expect(options).toMatchObject({
      redirect: "error",
      method: "POST",
      headers: { authorization: "Bearer test-key", "x-tenant-id": "school" },
    });
    expect(JSON.parse(String(options?.body))).toEqual({ actor });
  });

  it("encodes scope filters and pagination", async () => {
    const { client, transport } = fixture(Response.json({ pairs: [] }));
    await client.factScopes("a+b", ["one", "two"]);
    expect(transport.mock.calls[0][0]).toBe(
      "https://skills.example.test/competencies/v1/learning-facts/scopes?cursor=a%2Bb&subjectIds=one%2Ctwo",
    );
  });

  it("transfers evidence as multipart with the actor and original metadata", async () => {
    const { client, transport } = fixture(Response.json({ id: "doc" }));
    const metadata = { subjectId: "p", competencyId: "c", name: "e.pdf", contentType: "application/pdf" };
    await client.uploadAttachment(actor, metadata, new Uint8Array([1, 2]));
    const form = transport.mock.calls[0][1]?.body as FormData;
    expect(JSON.parse(String(form.get("actor")))).toEqual(actor);
    expect(JSON.parse(String(form.get("metadata")))).toEqual(metadata);
    expect((form.get("file") as File).name).toBe("e.pdf");
  });

  it("keeps safe reason codes without reflecting upstream messages", async () => {
    const { client } = fixture(Response.json({ reason: "conflict", operationId: "private details" }, { status: 409 }));
    await expect(client.summary(actor)).rejects.toMatchObject({ status: 409, reason: "conflict", operationId: undefined });
  });
});
