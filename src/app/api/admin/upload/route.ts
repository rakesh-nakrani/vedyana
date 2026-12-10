import { getAdmin } from "@/lib/auth";
import { saveDocument, saveImage } from "@/lib/uploads";

/** Admin image / PDF upload. Returns { url }. */
export async function POST(request: Request) {
  if (!(await getAdmin())) return Response.json({ error: "Not signed in" }, { status: 401 });
  const fd = await request.formData();
  const file = fd.get("file");
  const kind = String(fd.get("kind") || "image");
  if (!(file instanceof File) || !file.size) return Response.json({ error: "No file" }, { status: 400 });
  try {
    const url = kind === "document" ? await saveDocument(file, "documents") : await saveImage(file, "images", 2000);
    return Response.json({ url });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Upload failed" }, { status: 400 });
  }
}
