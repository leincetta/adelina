import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * A story is a case study: one person, project or gathering, told on its own
 * page with its own look. Stories link to the flavors (recipes) that were part
 * of them, and the same flavor can live in many stories, each with a note on
 * what changed that time.
 */
export const story = defineType({
  name: "story",
  title: "Story",
  type: "document",
  groups: [
    { name: "story", title: "Story", default: true },
    { name: "flavors", title: "Flavors" },
    { name: "feeling", title: "Feeling" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "story",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      group: "story",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "date",
      title: "Date",
      description: "When it happened. Stories are listed newest first.",
      type: "date",
      group: "story",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "dateLabel",
      title: "When (label)",
      description: 'Optional. Shown instead of the date, e.g. "Summers in Villa Adelina".',
      type: "string",
      group: "story",
    }),
    defineField({
      name: "place",
      title: "Place",
      description: 'E.g. "A fifth-floor studio in Brooklyn."',
      type: "string",
      group: "story",
    }),
    defineField({
      name: "dek",
      title: "Dek",
      description: "One or two sentences under the title. Also used on the stories index.",
      type: "text",
      rows: 2,
      group: "story",
      validation: (rule) => rule.required().max(220),
    }),
    defineField({
      name: "people",
      title: "People",
      description: "Who this story belongs to. Only list people who said yes to being here.",
      type: "array",
      group: "story",
      of: [
        defineArrayMember({
          type: "object",
          name: "person",
          fields: [
            defineField({ name: "name", title: "Name", type: "string", validation: (r) => r.required() }),
            defineField({ name: "role", title: "Role in the story", type: "string" }),
          ],
          preview: { select: { title: "name", subtitle: "role" } },
        }),
      ],
    }),
    defineField({
      name: "heroImage",
      title: "Hero image",
      type: "image",
      group: "story",
      options: { hotspot: true },
    }),
    defineField({
      name: "chapters",
      title: "Chapters",
      description: "The story, in short chapters. Blank lines split paragraphs.",
      type: "array",
      group: "story",
      of: [
        defineArrayMember({
          type: "object",
          name: "chapter",
          fields: [
            defineField({ name: "label", title: "Label", description: 'Small text above the heading, e.g. "August".', type: "string" }),
            defineField({ name: "heading", title: "Heading", type: "string" }),
            defineField({ name: "body", title: "Body", type: "text", rows: 8, validation: (r) => r.required() }),
            defineField({ name: "image", title: "Image", type: "image", options: { hotspot: true } }),
            defineField({ name: "imageCaption", title: "Image caption", type: "string" }),
          ],
          preview: { select: { title: "heading", subtitle: "label", media: "image" } },
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "pullQuote",
      title: "Pull quote",
      type: "text",
      rows: 2,
      group: "story",
    }),
    defineField({
      name: "punctum",
      title: "Punctum",
      description: "The small detail that pricks you, the one that brings the whole moment back. One line. Shown in the story and on the About page.",
      type: "string",
      group: "story",
    }),
    defineField({
      name: "punctumEs",
      title: "Punctum (castellano)",
      description: "The same line in Spanish. Shown next to the English on the home page.",
      type: "string",
      group: "story",
    }),
    defineField({
      name: "inside",
      title: "What's inside",
      description: "The parts that make it, e.g. the gelato, the layer, the cookie.",
      type: "array",
      group: "flavors",
      of: [
        defineArrayMember({
          type: "object",
          name: "component",
          fields: [
            defineField({ name: "name", title: "Name", type: "string", validation: (r) => r.required() }),
            defineField({ name: "detail", title: "Detail", type: "text", rows: 2 }),
          ],
          preview: { select: { title: "name", subtitle: "detail" } },
        }),
      ],
    }),
    defineField({
      name: "flavors",
      title: "Flavors in this story",
      description:
        "The same flavor can appear in many stories. Use the note to say what changed this time.",
      type: "array",
      group: "flavors",
      of: [
        defineArrayMember({
          type: "object",
          name: "flavorLink",
          fields: [
            defineField({
              name: "flavor",
              title: "Flavor",
              type: "reference",
              to: [{ type: "flavor" }],
              validation: (r) => r.required(),
            }),
            defineField({
              name: "note",
              title: "This time",
              description: 'What was different in this version, e.g. "Firmer, so it holds between cookies."',
              type: "text",
              rows: 2,
            }),
          ],
          preview: { select: { title: "flavor.name", subtitle: "note" } },
        }),
      ],
    }),
    defineField({
      name: "tasteHeading",
      title: "Taste it: heading",
      description: 'The invitation at the end, e.g. "Want to try what they tried?"',
      type: "string",
      group: "flavors",
    }),
    defineField({
      name: "tasteBody",
      title: "Taste it: body",
      type: "text",
      rows: 3,
      group: "flavors",
    }),
    defineField({
      name: "theme",
      title: "Feeling",
      description: "Every story gets its own look.",
      type: "object",
      group: "feeling",
      fields: [
        defineField({ name: "background", title: "Background color", type: "string", description: "Hex, e.g. #f2e4c9", validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/) }),
        defineField({ name: "foreground", title: "Text color", type: "string", validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/) }),
        defineField({ name: "accent", title: "Accent color", description: "A light fruit color from the Fiesta palette, for the shapes (scoop, lemons, cups). Text always uses the text color.", type: "string", validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/) }),
        defineField({ name: "secondary", title: "Second color", description: "Optional. The second cup in the two-cups motif, or the cherry on the one-scoop motif.", type: "string", validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/) }),
        defineField({
          name: "display",
          title: "Headline type",
          type: "string",
          options: {
            list: [
              { title: "Mint Grotesk Display (condensed, loud)", value: "mint-display" },
              { title: "Mint Grotesk (calm)", value: "mint" },
            ],
            layout: "radio",
          },
          initialValue: "mint-display",
        }),
        defineField({
          name: "motif",
          title: "Hero motif",
          description: "What appears in the hero when there's no photo.",
          type: "string",
          options: {
            list: [
              { title: "Stacked layers (sandwiches, layered things)", value: "layers" },
              { title: "Citrus slice", value: "citrus" },
              { title: "Two cups (one flavor per cup)", value: "cups" },
              { title: "One scoop (second color becomes a cherry on top)", value: "scoop" },
              { title: "Big title only", value: "title" },
            ],
            layout: "radio",
          },
          initialValue: "title",
        }),
      ],
    }),
  ],
  orderings: [
    { title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] },
  ],
  preview: {
    select: { title: "title", subtitle: "date", media: "heroImage" },
  },
});
