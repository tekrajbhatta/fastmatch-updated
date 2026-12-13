import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_KEYS, seoShape, type PageKey } from '@/lib/seo';

const schema = z.object({ pageKey: z.enum(PAGE_KEYS as [PageKey, ...PageKey[]]), ...seoShape });

// GET /api/admin/seo — the public pages' saved SEO wording, by page key
// (a page without any is left out: it shows its built-in wording).
export const GET = withErrorHandling(async (req: NextRequest) => {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  const rows = await prisma.pageSeo.findMany();
  return NextResponse.json(Object.fromEntries(rows.map(({ pageKey, metaTitle, metaDescription, keywords }) => [pageKey, { metaTitle, metaDescription, keywords }])));
});

// PUT /api/admin/seo { pageKey, metaTitle, metaDescription, keywords } — save
// one page's wording. A blank field goes back to the built-in wording.
export const PUT = withErrorHandling(async (req: NextRequest) => {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message]));
    return NextResponse.json({ error: 'Please check the highlighted fields.', fieldErrors }, { status: 400 });
  }
  const { pageKey, ...fields } = parsed.data;
  const { metaTitle, metaDescription, keywords } = await prisma.pageSeo.upsert({ where: { pageKey }, create: { pageKey, ...fields }, update: fields });
  return NextResponse.json({ metaTitle, metaDescription, keywords });
});
