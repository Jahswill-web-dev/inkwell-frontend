import { z } from "zod";

const requiredText = z.string().trim().min(1, "This field is required.");

export const sectionContentBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: requiredText }).strict(),
  z.object({ type: z.literal("subheading"), text: requiredText }).strict(),
  z
    .object({
      type: z.literal("bulleted_list"),
      items: z.array(requiredText).min(1),
    })
    .strict(),
  z
    .object({
      type: z.literal("numbered_list"),
      items: z.array(requiredText).min(1),
    })
    .strict(),
]);

export type SectionContentBlock = z.infer<typeof sectionContentBlockSchema>;
