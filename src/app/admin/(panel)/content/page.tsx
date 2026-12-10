import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { readSetting } from "@/lib/data";
import { ActionForm, ImageField, LinesField, ListEditor, SubmitButton } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { saveCertificates, saveFaq, saveHome } from "../actions/content";

export const metadata = { title: "Home page & FAQ" };

const ICONS = ["leaf", "flask", "truck", "headset", "shield", "sun", "moon", "spoon", "glass", "pouch", "heart", "star"];
const SECTIONS = [
  { key: "home", label: "Home page" },
  { key: "faq", label: "FAQ page" },
  { key: "certificates", label: "Certificates" },
] as const;

export default async function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  await connection();
  const sp = await searchParams;
  const tab = SECTIONS.find((s) => s.key === sp.tab)?.key ?? "home";
  return (
    <>
      <PageHeader title="Home page & FAQ" subtitle="Changes appear on the store as soon as you save." />
      <nav className="mb-4 flex gap-1">
        {SECTIONS.map((s) => (
          <Link key={s.key} href={`/admin/content?tab=${s.key}`} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${s.key === tab ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>{s.label}</Link>
        ))}
      </nav>
      {tab === "home" && <HomeForm />}
      {tab === "faq" && <FaqForm />}
      {tab === "certificates" && <CertForm />}
    </>
  );
}

async function HomeForm() {
  const [h, prods] = await Promise.all([readSetting("home"), db.select({ slug: products.slug, name: products.name }).from(products)]);
  return (
    <ActionForm action={saveHome} className="space-y-5">
      <Card title="Announcement bar">
        <LinesField name="announcements" initial={h.announcements} rows={3} label="Messages (one per line)" />
      </Card>
      <Card title="Hero (top of the page)">
        <div className="grid gap-3 sm:grid-cols-2">
          <In name="hero.eyebrow" label="Small text above title" v={h.hero.eyebrow} />
          <In name="hero.ctaLabel" label="Button text" v={h.hero.ctaLabel} />
          <In name="hero.title" label="Title" v={h.hero.title} wide />
          <Ta name="hero.subtitle" label="Subtitle" v={h.hero.subtitle} />
          <ImageField name="hero.image" label="Image" defaultValue={h.hero.image} />
          <In name="hero.imageAlt" label="Image description" v={h.hero.imageAlt} />
        </div>
      </Card>
      <Card title="Featured product">
        <select name="featuredSlug" defaultValue={h.featuredSlug} className="a-input">
          {prods.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </Card>
      <Card title="Trust badges">
        <ListEditor name="trustBadges" initial={h.trustBadges} titleKey="title" addLabel="Add badge" fields={[{ key: "icon", label: "Icon", type: "select", options: ICONS }, { key: "title", label: "Title" }, { key: "text", label: "Text" }]} />
      </Card>
      <Card title="Nightly ritual section">
        <div className="grid gap-3 sm:grid-cols-2">
          <In name="ritual.eyebrow" label="Small text" v={h.ritual.eyebrow} />
          <In name="ritual.title" label="Title" v={h.ritual.title} />
          <Ta name="ritual.text" label="Text" v={h.ritual.text} />
          <ImageField name="ritual.image" label="Image" defaultValue={h.ritual.image} />
        </div>
      </Card>
      <Card title="Gut health section">
        <div className="grid gap-3 sm:grid-cols-2">
          <In name="gut.eyebrow" label="Small text" v={h.gut.eyebrow} />
          <In name="gut.title" label="Title" v={h.gut.title} />
          <Ta name="gut.text" label="Text" v={h.gut.text} />
          <ImageField name="gut.image" label="Image" defaultValue={h.gut.image} />
          <div className="sm:col-span-2"><LinesField name="gut.points" initial={h.gut.points} rows={3} label="Points (one per line)" /></div>
        </div>
      </Card>
      <Card title="Why Vedyana">
        <ListEditor name="why" initial={h.why} titleKey="title" addLabel="Add reason" fields={[{ key: "title", label: "Title" }, { key: "text", label: "Text" }]} />
      </Card>
      <Card title="Our story">
        <div className="grid gap-3 sm:grid-cols-2">
          <In name="story.eyebrow" label="Small text" v={h.story.eyebrow} />
          <In name="story.title" label="Title" v={h.story.title} />
          <Ta name="story.text" label="Text" v={h.story.text} />
          <In name="story.quote" label="Quote" v={h.story.quote} />
          <ImageField name="story.image" label="Image" defaultValue={h.story.image} />
        </div>
      </Card>
      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <SubmitButton>Save home page</SubmitButton>
      </div>
    </ActionForm>
  );
}

async function FaqForm() {
  const groups = await readSetting("faq");
  const all = [...groups, { group: "", items: [] }];
  return (
    <ActionForm action={saveFaq} className="space-y-5">
      {all.map((g, i) => (
        <Card key={i} title={g.group || "New group (fill in to add)"}>
          <In name="group" label="Group name" v={g.group} />
          <div className="mt-3">
            <ListEditor name={`items_${i}`} initial={g.items} titleKey="q" addLabel="Add question" fields={[{ key: "q", label: "Question" }, { key: "a", label: "Answer", type: "textarea" }]} />
          </div>
          <p className="mt-2 text-xs text-slate-500">To delete a group, remove all its questions.</p>
        </Card>
      ))}
      <SubmitButton>Save FAQ</SubmitButton>
    </ActionForm>
  );
}

async function CertForm() {
  const certs = await readSetting("certificates");
  return (
    <ActionForm action={saveCertificates}>
      <Card title="Certificates & licences">
        <p className="mb-3 text-sm text-slate-500">Upload a photo or PDF of each certificate (FSSAI, ISO, GMP, lab reports). They appear on the Certificates page.</p>
        <ListEditor name="certificates" initial={certs} titleKey="title" addLabel="Add certificate" fields={[{ key: "title", label: "Title (e.g. FSSAI licence)" }, { key: "number", label: "Number" }, { key: "file", label: "Image / PDF", type: "document" }]} />
      </Card>
      <div className="mt-4"><SubmitButton>Save certificates</SubmitButton></div>
    </ActionForm>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="a-card p-4">
      <h2 className="mb-3 font-bold">{title}</h2>
      {children}
    </section>
  );
}
function In({ name, label, v, wide }: { name: string; label: string; v: string; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="a-label">{label}</span>
      <input name={name} defaultValue={v} className="a-input" />
    </label>
  );
}
function Ta({ name, label, v }: { name: string; label: string; v: string }) {
  return (
    <label className="block sm:col-span-2">
      <span className="a-label">{label}</span>
      <textarea name={name} defaultValue={v} rows={3} className="a-input" />
    </label>
  );
}
